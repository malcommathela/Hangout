export const config = {
  apiUrl: (process.env.NEXT_PUBLIC_API_URL ?? "http://814c7239.execute-api.localhost.localstack.cloud:4566").replace(/\/$/, ""),
  cognitoRegion: process.env.NEXT_PUBLIC_AWS_REGION ?? "us-east-1",
  cognitoEndpoint: process.env.NEXT_PUBLIC_COGNITO_ENDPOINT ?? "http://localhost:4566",
  userPoolId: process.env.NEXT_PUBLIC_USER_POOL_ID ?? "",
  userPoolClientId: process.env.NEXT_PUBLIC_USER_POOL_CLIENT_ID ?? "",
};
