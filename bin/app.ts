import * as cdk from "aws-cdk-lib";
import { HangoutStack } from "../lib/hangout-stack";

const app = new cdk.App();
const stage = app.node.tryGetContext("stage") ?? process.env.STAGE ?? "dev";
new HangoutStack(app, `Hangout-${stage}`, {
  stage,
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region:
      process.env.CDK_DEFAULT_REGION ??
      process.env.AWS_REGION ??
      app.node.tryGetContext("region"),
  },
});
