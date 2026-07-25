import { describe, it, expect, vi, beforeEach } from "vitest";

import type { AIProvider } from "../ai/types";

import { SecurityAgent } from "./security-agent";

describe("SecurityAgent", () => {
  let agent: SecurityAgent;
  let mockAIProvider: AIProvider;

  beforeEach(() => {
    agent = new SecurityAgent();
    mockAIProvider = { name: "test-provider", generate: vi.fn() };
  });

  describe("execute", () => {
    it("should generate valid security architecture", async () => {
      const mockResponse = {
        authentication_security: {
          strategy: "JWT with refresh tokens",
          implementation_notes: [
            "Use bcrypt for password hashing (12 rounds)",
            "Implement refresh token rotation",
            "Store tokens in httpOnly cookies",
            "Add token expiration (15 min access, 7 day refresh)",
          ],
          session_management: "Stateless JWT with Redis for blacklisting",
          password_requirements: "Min 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char",
        },
        authorization_security: {
          model: "Role-Based Access Control (RBAC)",
          implementation: [
            "Define roles in database",
            "Middleware checks user roles",
            "Permission checks at service layer",
          ],
          role_definitions: ["Admin", "User", "Guest"],
        },
        data_security: {
          encryption_at_rest: "AES-256 encryption for sensitive fields",
          encryption_in_transit: "TLS 1.3 for all connections",
          sensitive_data_handling: [
            "PII encrypted in database",
            "Credit cards tokenized via Stripe",
            "API keys hashed",
            "Passwords never logged",
          ],
          data_retention: "30 days for logs, 7 years for financial records",
        },
        api_security: {
          rate_limiting: "100 requests per minute per user",
          input_validation: [
            "Zod schema validation",
            "SQL injection prevention via ORM",
            "XSS prevention via sanitization",
            "File upload size limits",
          ],
          csrf_protection: "SameSite cookies + CSRF tokens for state-changing operations",
          cors_policy: "Whitelist specific origins only",
        },
        infrastructure_security: {
          network_security: [
            "VPC with private subnets",
            "WAF in front of API",
            "DDoS protection via Cloudflare",
          ],
          secrets_management: "AWS Secrets Manager for credentials",
          logging_monitoring: [
            "Centralized logging with CloudWatch",
            "Security alerts for failed auth attempts",
            "Audit logs for admin actions",
          ],
          backup_strategy: "Daily encrypted backups with 30-day retention",
        },
        compliance: {
          standards: ["GDPR", "SOC2"],
          requirements: [
            "Right to deletion implementation",
            "Data export functionality",
            "Consent management",
            "Security incident response plan",
          ],
          audit_trail: "All admin actions logged with timestamp and user",
        },
        threat_model: [
          { threat: "SQL Injection", severity: "critical", likelihood: "medium", mitigation: "Use parameterized queries" },
          { threat: "XSS attacks", severity: "high", likelihood: "medium", mitigation: "Input sanitization and CSP" },
          { threat: "CSRF attacks", severity: "high", likelihood: "medium", mitigation: "CSRF tokens and SameSite cookies" },
          { threat: "Brute force login", severity: "high", likelihood: "high", mitigation: "Rate limiting and account lockout" },
          { threat: "Session hijacking", severity: "critical", likelihood: "low", mitigation: "Secure cookies and HTTPS only" },
          { threat: "DDoS attacks", severity: "high", likelihood: "medium", mitigation: "CDN and rate limiting" },
        ],
        security_checklist: [
          "Enable HTTPS everywhere",
          "Set secure HTTP headers (CSP, HSTS, etc.)",
          "Implement rate limiting on all endpoints",
          "Validate and sanitize all user inputs",
          "Use parameterized queries for database",
          "Hash passwords with bcrypt",
          "Implement proper session management",
          "Set up monitoring and alerting",
          "Regular security audits",
          "Dependency vulnerability scanning",
        ],
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(mockResponse),
        usage: { promptTokens: 2500, completionTokens: 2000, totalTokens: 4500 },
      });

      const result = await agent.execute(mockAIProvider, {
        projectName: "Test",
        projectDescription: "Test",
        analyzerOutput: {},
        prdOutput: {},
        architectureOutput: {},
        databaseOutput: {},
        backendOutput: {},
        apiOutput: {},
      });

      expect(result.authentication_security.implementation_notes).toHaveLength(4);
      expect(result.authorization_security.role_definitions).toHaveLength(3);
      expect(result.data_security.sensitive_data_handling).toHaveLength(4);
      expect(result.threat_model).toHaveLength(6);
      expect(result.security_checklist).toHaveLength(10);
    });
  });

  describe("getTokenEstimate", () => {
    it("should estimate tokens", () => {
      const estimate = agent.getTokenEstimate({
        projectName: "Test",
        projectDescription: "Test",
        analyzerOutput: {},
        prdOutput: {},
        architectureOutput: {},
        databaseOutput: {},
        backendOutput: {},
        apiOutput: {},
      });
      expect(estimate.input).toBe(2500);
      expect(estimate.output).toBe(2000);
    });
  });
});
