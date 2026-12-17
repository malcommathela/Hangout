import * as path from "path";
import * as cdk from "aws-cdk-lib";
import * as apigwv2 from "aws-cdk-lib/aws-apigatewayv2";
import * as integrations from "aws-cdk-lib/aws-apigatewayv2-integrations";
import { HttpJwtAuthorizer } from "aws-cdk-lib/aws-apigatewayv2-authorizers";
import * as cognito from "aws-cdk-lib/aws-cognito";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as nodejs from "aws-cdk-lib/aws-lambda-nodejs";
import { Construct } from "constructs";

export interface HangoutStackProps extends cdk.StackProps {
  stage: string;
}

export class HangoutStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: HangoutStackProps) {
    super(scope, id, props);
    const stage = props.stage;
    const prefix = `hangout-${stage}`;

    const usersTable = new dynamodb.Table(this, "UsersTable", {
      tableName: `${prefix}-users`,
      partitionKey: { name: "PK", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "SK", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const gatheringsTable = new dynamodb.Table(this, "GatheringsTable", {
      tableName: `${prefix}-gatherings`,
      partitionKey: { name: "PK", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "SK", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });
    gatheringsTable.addGlobalSecondaryIndex({
      indexName: "GSI1",
      partitionKey: { name: "GSI1PK", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "GSI1SK", type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    const participationsTable = new dynamodb.Table(
      this,
      "ParticipationsTable",
      {
        tableName: `${prefix}-participations`,
        partitionKey: { name: "PK", type: dynamodb.AttributeType.STRING },
        sortKey: { name: "SK", type: dynamodb.AttributeType.STRING },
        billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
        removalPolicy: cdk.RemovalPolicy.DESTROY,
      },
    );
    participationsTable.addGlobalSecondaryIndex({
      indexName: "GSI1",
      partitionKey: { name: "GSI1PK", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "GSI1SK", type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    const userPool = new cognito.UserPool(this, "UserPool", {
      userPoolName: `${prefix}-users`,
      selfSignUpEnabled: true,
      signInAliases: { email: true },
      autoVerify: { email: true },
      passwordPolicy: {
        minLength: 8,
        requireLowercase: true,
        requireUppercase: true,
        requireDigits: true,
        requireSymbols: true,
        tempPasswordValidity: cdk.Duration.days(7),
      },
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });
    const isLocalStack =
      this.node.tryGetContext("localstack") === true ||
      this.node.tryGetContext("localstack") === "true";
    const userPoolClient = userPool.addClient("WebClient", {
      userPoolClientName: `${prefix}-web-client`,
      authFlows: { userPassword: true, userSrp: true },
      generateSecret: false,
    });

    const apiFunction = new nodejs.NodejsFunction(this, "ApiFunction", {
      functionName: `${prefix}-api`,
      runtime: lambda.Runtime.NODEJS_22_X,
      entry: path.join(__dirname, "..", "src", "index.ts"),
      handler: "handler",
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      environment: {
        STAGE: stage,
        USERS_TABLE: usersTable.tableName,
        GATHERINGS_TABLE: gatheringsTable.tableName,
        PARTICIPATIONS_TABLE: participationsTable.tableName,
        ...(isLocalStack
          ? {
              AWS_ENDPOINT_URL_DYNAMODB: "http://host.docker.internal:4566",
            }
          : {}),
      },
      bundling: {
        externalModules: ["@aws-sdk/*"],
        minify: true,
        sourceMap: true,
      },
    });
    usersTable.grantReadWriteData(apiFunction);
    gatheringsTable.grantReadWriteData(apiFunction);
    participationsTable.grantReadWriteData(apiFunction);

    const authorizer = new HttpJwtAuthorizer(
      "JwtAuthorizer",
      userPool.userPoolProviderUrl,
      {
        jwtAudience: [userPoolClient.userPoolClientId],
        identitySource: ["$request.header.Authorization"],
      },
    );

    const httpApi = new apigwv2.HttpApi(this, "HttpApi", {
      apiName: `${prefix}-api`,
      description: "Hangout backend HTTP API",
      corsPreflight: {
        allowOrigins: ["*"],
        allowMethods: [
          apigwv2.CorsHttpMethod.GET,
          apigwv2.CorsHttpMethod.POST,
          apigwv2.CorsHttpMethod.PUT,
          apigwv2.CorsHttpMethod.PATCH,
          apigwv2.CorsHttpMethod.DELETE,
          apigwv2.CorsHttpMethod.OPTIONS,
        ],
        allowHeaders: ["Authorization", "Content-Type"],
      },
    });

    const integration = new integrations.HttpLambdaIntegration(
      "ApiIntegration",
      apiFunction,
    );

    httpApi.addRoutes({
      path: "/health",
      methods: [apigwv2.HttpMethod.GET],
      integration,
    });

    const protectedRoutes: Array<{
      path: string;
      methods: apigwv2.HttpMethod[];
    }> = [
      {
        path: "/profile",
        methods: [
          apigwv2.HttpMethod.POST,
          apigwv2.HttpMethod.GET,
          apigwv2.HttpMethod.PATCH,
          apigwv2.HttpMethod.PUT,
        ],
      },
      { path: "/gatherings", methods: [apigwv2.HttpMethod.POST] },
      {
        path: "/gatherings/{gatheringId}/cancel",
        methods: [apigwv2.HttpMethod.POST],
      },
      {
        path: "/gatherings/{gatheringId}/participations",
        methods: [apigwv2.HttpMethod.POST, apigwv2.HttpMethod.GET],
      },
      {
        path: "/gatherings/{gatheringId}/participations/{participantId}/approve",
        methods: [apigwv2.HttpMethod.POST],
      },
      {
        path: "/gatherings/{gatheringId}/participations/{participantId}/decline",
        methods: [apigwv2.HttpMethod.POST],
      },
      { path: "/my-participations", methods: [apigwv2.HttpMethod.GET] },
    ];
    for (const route of protectedRoutes) {
      httpApi.addRoutes({
        path: route.path,
        methods: route.methods,
        integration,
        authorizer,
      });
    }
    httpApi.addRoutes({
      path: "/gatherings",
      methods: [apigwv2.HttpMethod.GET],
      integration,
    });
    httpApi.addRoutes({
      path: "/gatherings/{gatheringId}",
      methods: [apigwv2.HttpMethod.GET],
      integration,
    });

    new cdk.CfnOutput(this, "ApiUrl", { value: httpApi.apiEndpoint });
    new cdk.CfnOutput(this, "UserPoolId", { value: userPool.userPoolId });
    new cdk.CfnOutput(this, "UserPoolClientId", {
      value: userPoolClient.userPoolClientId,
    });
    new cdk.CfnOutput(this, "UsersTableName", { value: usersTable.tableName });
    new cdk.CfnOutput(this, "GatheringsTableName", {
      value: gatheringsTable.tableName,
    });
    new cdk.CfnOutput(this, "ParticipationsTableName", {
      value: participationsTable.tableName,
    });
  }
}
