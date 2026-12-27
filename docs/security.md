# Security

CloudCraft is designed as a small reference architecture, not as a claim of production certification.

## Controls

- S3 Block Public Access is enabled.
- CloudFront reads the S3 origin through an Origin Access Identity.
- S3 and DynamoDB use server-side encryption.
- DynamoDB point-in-time recovery is enabled.
- Lambda permissions are limited to the application table and CloudWatch log streams.
- API input is validated before persistence.
- The public read-only `GET /items` route is separated from `PUT /items`, which requires AWS IAM/SigV4 authorization; the HTTP API stage also applies request throttling.
- Client responses avoid exposing internal exception details.
- No AWS credentials are required by the browser.
- CI has `contents: read` and performs IaC security scanning.

## CORS

The template exposes `AllowedOrigin` because the API is consumed by the static frontend. The default `*` is convenient for a demo but should be replaced with the exact CloudFront origin for a production deployment.

## Threat-model boundaries

The showcase does not include authentication, WAF, custom domains, or private networking because they are not required by the current product purpose. Those controls should be added if CloudCraft evolves into a multi-user or internet-facing production application.

## Cost-conscious scanner exceptions

The Checkov workflow keeps its default fail-on-findings behavior for the controls it evaluates. It explicitly excludes the following checks because they do not fit this small, low-traffic demonstration architecture:

- **S3 access logging and versioning:** the bucket stores replaceable static website assets, not customer uploads or source-of-truth records. Enabling versioning would retain files removed by deployment sync; access logging would require a separate destination and retention management.
- **DynamoDB customer-managed KMS key:** DynamoDB encryption at rest is enabled with the AWS-owned key. A customer-managed key is appropriate when a workload requires customer-controlled key policy or audit separation, but it adds key-management and request costs here.
- **CloudWatch Logs customer-managed KMS key:** log groups use service-managed encryption and contain request metadata or operational errors, not secrets.
- **Lambda VPC attachment:** both functions call public AWS service endpoints and do not access private subnets. A VPC attachment would add networking complexity and could require paid NAT or endpoint resources without adding a meaningful boundary.
- **Lambda DLQ:** API Gateway invokes the functions synchronously; the caller receives the function's error response. An asynchronous dead-letter queue does not change this request/response failure path.
- **Lambda environment-variable CMK:** the only configured variable is the DynamoDB table name, not a credential or secret.
- **CloudFront WAF and distribution access logs:** this is a low-traffic portfolio demo. WAF and long-lived CDN log storage add recurring costs; add them before using the architecture for a public production service.

These are deliberate scope decisions, not claims that the controls are unnecessary for production. The template still enables S3 public-access blocking and encryption, DynamoDB point-in-time recovery and encryption, HTTPS-only CloudFront delivery with an explicit TLS minimum, API access logging, Lambda concurrency limits, and least-privilege IAM.
- **CloudFront TLS scanner false positive:** the distribution uses the CloudFront-managed default certificate rather than a custom ACM certificate. The template explicitly sets `MinimumProtocolVersion: TLSv1.2_2021`; Checkov 3.4.17 does not recognize this setting with `CloudFrontDefaultCertificate: true`, so only that check is excluded while the explicit CloudFormation setting remains.
