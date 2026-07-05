"use client";

import React, { useState, useEffect } from "react";
import { 
  CreditCard,
  Zap,
  Check,
  X,
  Calendar,
  TrendingUp,
  Settings,
  Download,
  AlertTriangle,
  Crown,
  Users,
  Cpu,
  FileText,
  Mail,
  Shield,
  Plus,
  Trash2,
  ExternalLink
} from "lucide-react";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/data-display/Card";
import { Button } from "@/components/foundation/Button";
import { Badge } from "@/components/foundation/Badge";
import { useToast } from "@/components/feedback/Toast";
import { billingApi, formatPrice, formatUsage, calculateYearlySavings } from "@/lib/api/billing";
import type { SubscriptionPlan, UserSubscription, UserUsage, PlanLimits } from "@/lib/api/billing";

import styles from "./page.module.css";

type BillingTab = "overview" | "plans" | "usage" | "payment-methods";

export default function BillingPage() {
  const { toast } = useToast();
  const showToast = (title: string, variant: "default" | "success" | "error" = "default") => {
    toast({ title, variant });
  };

  const [activeTab, setActiveTab] = useState<BillingTab>("overview");
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [usage, setUsage] = useState<{ usage: any; limits: PlanLimits | null } | null>(null);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [upgrading, setUpgrading] = useState<string | null>(null);

  useEffect(() => {
    loadBillingData();
  }, []);

  const loadBillingData = async () => {
    try {
      setLoading(true);
      
      const [plansRes, subscriptionRes, usageRes] = await Promise.all([
        billingApi.getPlans(),
        billingApi.getSubscription(),
        billingApi.getUsage(),
      ]);

      if (plansRes.success) setPlans(plansRes.data);
      if (subscriptionRes.success) setSubscription(subscriptionRes.data);
      if (usageRes.success) setUsage(usageRes.data);
      
    } catch (error) {
      console.error("Failed to load billing data:", error);
      showToast("Failed to load billing information", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async (planId: string) => {
    try {
      setUpgrading(planId);
      
      const response = await billingApi.createSubscription({
        planId,
        billingCycle,
      });

      if (response.success) {
        // Redirect to Stripe checkout
        window.location.href = response.data.url;
      }
    } catch (error) {
      console.error("Failed to create subscription:", error);
      showToast("Failed to start checkout process", "error");
    } finally {
      setUpgrading(null);
    }
  };

  const handleCancelSubscription = async () => {
    if (!confirm("Are you sure you want to cancel your subscription? You'll lose access to premium features at the end of your billing period.")) {
      return;
    }

    try {
      await billingApi.cancelSubscription(true);
      showToast("Subscription will be canceled at the end of your billing period", "success");
      loadBillingData();
    } catch (error) {
      console.error("Failed to cancel subscription:", error);
      showToast("Failed to cancel subscription", "error");
    }
  };

  const handleManageBilling = async () => {
    try {
      const response = await billingApi.createPortalSession();
      if (response.success) {
        window.open(response.data.url, "_blank");
      }
    } catch (error) {
      console.error("Failed to open billing portal:", error);
      showToast("Failed to open billing portal", "error");
    }
  };

  const getUsagePercentage = (used: number, limit: number): number => {
    if (limit === 0) return 0;
    return Math.min((used / limit) * 100, 100);
  };

  const getCurrentPlan = (): SubscriptionPlan | null => {
    if (!subscription) {
      return plans.find(p => p.id === "free") || null;
    }
    return subscription.plan || plans.find(p => p.id === subscription.planId) || null;
  };

  const isCurrentPlan = (planId: string): boolean => {
    const current = getCurrentPlan();
    return current?.id === planId;
  };

  const getPlanIcon = (planId: string) => {
    switch (planId) {
      case "free": return <FileText size={20} />;
      case "starter": return <Zap size={20} />;
      case "professional": return <Crown size={20} />;
      case "enterprise": return <Shield size={20} />;
      default: return <FileText size={20} />;
    }
  };

  const getPlanFeatures = (features: any) => {
    const featureList = [];
    
    if (features.generations) {
      featureList.push(`${features.generations === "unlimited" ? "Unlimited" : features.generations} generations`);
    }
    if (features.projects) {
      featureList.push(`${features.projects === "unlimited" ? "Unlimited" : features.projects} projects`);
    }
    if (features.agents) {
      const agentText = features.agents === "all" ? "All AI agents" : `${features.agents.length} AI agents`;
      featureList.push(agentText);
    }
    if (features.export_formats) {
      featureList.push(`${features.export_formats.length} export formats`);
    }
    if (features.support) {
      featureList.push(`${features.support} support`);
    }
    if (features.api_access) featureList.push("API access");
    if (features.sso) featureList.push("SSO authentication");
    if (features.custom_agents) featureList.push("Custom AI agents");

    return featureList;
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>Loading billing information...</div>
      </div>
    );
  }

  const currentPlan = getCurrentPlan();
  const currentUsage = usage?.usage;
  const currentLimits = usage?.limits;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.headerIcon}>
            <CreditCard size={32} />
          </div>
          <div>
            <h1 className={styles.title}>Billing & Subscription</h1>
            <p className={styles.subtitle}>
              Manage your subscription, usage, and payment methods
            </p>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className={styles.tabs}>
        {[
          { id: "overview", label: "Overview", icon: TrendingUp },
          { id: "plans", label: "Plans", icon: Crown },
          { id: "usage", label: "Usage", icon: Cpu },
          { id: "payment-methods", label: "Payment Methods", icon: CreditCard },
        ].map((tab) => (
          <button
            key={tab.id}
            className={`${styles.tab} ${activeTab === tab.id ? styles.activeTab : ""}`}
            onClick={() => setActiveTab(tab.id as BillingTab)}
          >
            <tab.icon size={16} />
            {tab.label}
          </button>
        ))}
      </div>

      <div className={styles.content}>
        {/* Overview Tab */}
        {activeTab === "overview" && (
          <div className={styles.overview}>
            <div className={styles.overviewGrid}>
              {/* Current Plan */}
              <Card className={styles.currentPlanCard}>
                <CardHeader>
                  <CardTitle className={styles.cardTitle}>
                    <div className={styles.planTitleRow}>
                      <div className={styles.planIcon}>
                        {currentPlan && getPlanIcon(currentPlan.id)}
                      </div>
                      <div>
                        <div className={styles.planName}>
                          {currentPlan?.name || "Unknown"} Plan
                        </div>
                        {subscription?.status && (
                          <Badge 
                            variant={subscription.status === "active" ? "success" : "warning"}
                            className={styles.statusBadge}
                          >
                            {subscription.status}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {currentPlan && (
                    <div className={styles.planDetails}>
                      <p className={styles.planDescription}>{currentPlan.description}</p>
                      
                      <div className={styles.planPricing}>
                        {currentPlan.id !== "free" && subscription && (
                          <div className={styles.pricingInfo}>
                            <div className={styles.currentPrice}>
                              {formatPrice(
                                subscription.billingCycle === "monthly" 
                                  ? currentPlan.priceMonthly 
                                  : currentPlan.priceYearly
                              )}
                              <span className={styles.billingPeriod}>
                                /{subscription.billingCycle === "monthly" ? "month" : "year"}
                              </span>
                            </div>
                            {subscription.currentPeriodEnd && (
                              <div className={styles.renewalInfo}>
                                Renews {subscription.cancelAtPeriodEnd ? "never" : `on ${new Date(subscription.currentPeriodEnd).toLocaleDateString()}`}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className={styles.planActions}>
                        {currentPlan.id === "free" && (
                          <Button onClick={() => setActiveTab("plans")}>
                            <Zap size={16} />
                            Upgrade Plan
                          </Button>
                        )}
                        
                        {subscription && subscription.status === "active" && (
                          <>
                            <Button variant="outline" onClick={handleManageBilling}>
                              <Settings size={16} />
                              Manage Billing
                            </Button>
                            
                            {!subscription.cancelAtPeriodEnd && (
                              <Button variant="outline" onClick={handleCancelSubscription}>
                                Cancel Subscription
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Usage Summary */}
              <Card className={styles.usageCard}>
                <CardHeader>
                  <CardTitle>Current Usage</CardTitle>
                </CardHeader>
                <CardContent>
                  {currentUsage && currentLimits ? (
                    <div className={styles.usageStats}>
                      <div className={styles.usageStat}>
                        <div className={styles.usageLabel}>Generations</div>
                        <div className={styles.usageValue}>
                          {currentUsage.generationsCount} / {formatUsage(currentLimits.monthly_generations)}
                        </div>
                        <div className={styles.usageBar}>
                          <div 
                            className={styles.usageProgress}
                            style={{ 
                              width: `${getUsagePercentage(currentUsage.generationsCount, currentLimits.monthly_generations)}%` 
                            }}
                          />
                        </div>
                      </div>

                      <div className={styles.usageStat}>
                        <div className={styles.usageLabel}>Tokens</div>
                        <div className={styles.usageValue}>
                          {formatUsage(currentUsage.tokensUsed)} / {formatUsage(currentLimits.monthly_tokens)}
                        </div>
                        <div className={styles.usageBar}>
                          <div 
                            className={styles.usageProgress}
                            style={{ 
                              width: `${getUsagePercentage(Number(currentUsage.tokensUsed), currentLimits.monthly_tokens)}%` 
                            }}
                          />
                        </div>
                      </div>

                      <div className={styles.usageStat}>
                        <div className={styles.usageLabel}>Projects</div>
                        <div className={styles.usageValue}>
                          {currentUsage.projectsCount} / {formatUsage(currentLimits.max_projects)}
                        </div>
                        <div className={styles.usageBar}>
                          <div 
                            className={styles.usageProgress}
                            style={{ 
                              width: `${getUsagePercentage(currentUsage.projectsCount, currentLimits.max_projects)}%` 
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className={styles.emptyUsage}>
                      <p>No usage data available for this period</p>
                    </div>
                  )}
                  
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setActiveTab("usage")}
                    className={styles.viewDetailsButton}
                  >
                    View Details
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* Cancellation Notice */}
            {subscription?.cancelAtPeriodEnd && (
              <Card className={styles.warningCard}>
                <CardContent className={styles.warningContent}>
                  <AlertTriangle size={20} />
                  <div>
                    <h4>Subscription Cancelling</h4>
                    <p>
                      Your subscription will end on {subscription.currentPeriodEnd && new Date(subscription.currentPeriodEnd).toLocaleDateString()}. 
                      You'll still have access to all features until then.
                    </p>
                  </div>
                  <Button variant="outline" onClick={handleManageBilling}>
                    Reactivate
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Plans Tab */}
        {activeTab === "plans" && (
          <div className={styles.plans}>
            <div className={styles.plansBillingToggle}>
              <div className={styles.billingToggle}>
                <button
                  className={`${styles.toggleButton} ${billingCycle === "monthly" ? styles.active : ""}`}
                  onClick={() => setBillingCycle("monthly")}
                >
                  Monthly
                </button>
                <button
                  className={`${styles.toggleButton} ${billingCycle === "yearly" ? styles.active : ""}`}
                  onClick={() => setBillingCycle("yearly")}
                >
                  Yearly
                  <Badge variant="success" className={styles.savingsBadge}>Save up to 17%</Badge>
                </button>
              </div>
            </div>

            <div className={styles.plansGrid}>
              {plans.map((plan) => {
                const features = getPlanFeatures(plan.features);
                const price = billingCycle === "monthly" ? plan.priceMonthly : plan.priceYearly;
                const savings = calculateYearlySavings(plan.priceMonthly, plan.priceYearly);
                const isCurrent = isCurrentPlan(plan.id);

                return (
                  <Card 
                    key={plan.id} 
                    className={`${styles.planCard} ${isCurrent ? styles.currentPlan : ""}`}
                  >
                    <CardHeader className={styles.planHeader}>
                      <div className={styles.planCardTitle}>
                        <div className={styles.planIcon}>
                          {getPlanIcon(plan.id)}
                        </div>
                        <div>
                          <div className={styles.planName}>{plan.name}</div>
                          {plan.description && (
                            <p className={styles.planDescription}>{plan.description}</p>
                          )}
                        </div>
                      </div>
                      
                      <div className={styles.planPricing}>
                        <div className={styles.planPrice}>
                          {formatPrice(price)}
                          <span className={styles.pricePeriod}>
                            /{billingCycle === "monthly" ? "mo" : "yr"}
                          </span>
                        </div>
                        {billingCycle === "yearly" && plan.id !== "free" && savings.savingsAmount > 0 && (
                          <div className={styles.yearlySavings}>
                            Save {formatPrice(savings.savingsAmount)} ({savings.savingsPercentage}%)
                          </div>
                        )}
                      </div>
                    </CardHeader>

                    <CardContent className={styles.planContent}>
                      <ul className={styles.featuresList}>
                        {features.map((feature, index) => (
                          <li key={index} className={styles.feature}>
                            <Check size={16} className={styles.checkIcon} />
                            {feature}
                          </li>
                        ))}
                      </ul>

                      <div className={styles.planAction}>
                        {isCurrent ? (
                          <Button disabled className={styles.currentPlanButton}>
                            <Check size={16} />
                            Current Plan
                          </Button>
                        ) : (
                          <Button
                            onClick={() => handleUpgrade(plan.id)}
                            disabled={upgrading === plan.id}
                            className={styles.upgradeButton}
                          >
                            {upgrading === plan.id ? "Processing..." : 
                              plan.id === "free" ? "Downgrade" : "Upgrade"}
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Usage Tab */}
        {activeTab === "usage" && (
          <div className={styles.usage}>
            <Card>
              <CardHeader>
                <CardTitle>Usage Details</CardTitle>
              </CardHeader>
              <CardContent>
                {currentUsage && currentLimits ? (
                  <div className={styles.detailedUsage}>
                    <div className={styles.usageMetrics}>
                      <div className={styles.metric}>
                        <div className={styles.metricIcon}>
                          <Zap size={24} />
                        </div>
                        <div className={styles.metricDetails}>
                          <div className={styles.metricLabel}>Generations</div>
                          <div className={styles.metricValue}>
                            {currentUsage.generationsCount}
                          </div>
                          <div className={styles.metricLimit}>
                            of {formatUsage(currentLimits.monthly_generations)} limit
                          </div>
                        </div>
                      </div>

                      <div className={styles.metric}>
                        <div className={styles.metricIcon}>
                          <Cpu size={24} />
                        </div>
                        <div className={styles.metricDetails}>
                          <div className={styles.metricLabel}>Tokens</div>
                          <div className={styles.metricValue}>
                            {formatUsage(currentUsage.tokensUsed)}
                          </div>
                          <div className={styles.metricLimit}>
                            of {formatUsage(currentLimits.monthly_tokens)} limit
                          </div>
                        </div>
                      </div>

                      <div className={styles.metric}>
                        <div className={styles.metricIcon}>
                          <FileText size={24} />
                        </div>
                        <div className={styles.metricDetails}>
                          <div className={styles.metricLabel}>Projects</div>
                          <div className={styles.metricValue}>
                            {currentUsage.projectsCount}
                          </div>
                          <div className={styles.metricLimit}>
                            of {formatUsage(currentLimits.max_projects)} limit
                          </div>
                        </div>
                      </div>

                      <div className={styles.metric}>
                        <div className={styles.metricIcon}>
                          <CreditCard size={24} />
                        </div>
                        <div className={styles.metricDetails}>
                          <div className={styles.metricLabel}>Total Cost</div>
                          <div className={styles.metricValue}>
                            {formatPrice(currentUsage.totalCost)}
                          </div>
                          <div className={styles.metricLimit}>
                            this billing period
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className={styles.usageActions}>
                      <Button variant="outline" onClick={() => setActiveTab("plans")}>
                        <Zap size={16} />
                        Upgrade for More Usage
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className={styles.emptyState}>
                    <Cpu size={48} />
                    <h3>No Usage Data</h3>
                    <p>Start generating projects to see your usage statistics.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Payment Methods Tab */}
        {activeTab === "payment-methods" && (
          <div className={styles.paymentMethods}>
            <Card>
              <CardHeader>
                <div className={styles.sectionHeader}>
                  <CardTitle>Payment Methods</CardTitle>
                  <Button onClick={handleManageBilling}>
                    <ExternalLink size={16} />
                    Manage in Stripe
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className={styles.paymentMethodsNote}>
                  <p>
                    Payment methods are securely managed through Stripe. 
                    Click "Manage in Stripe" to add, remove, or update your payment methods.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}