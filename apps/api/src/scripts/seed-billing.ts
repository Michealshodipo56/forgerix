#!/usr/bin/env tsx

/**
 * Seed billing tables with default subscription plans
 */

import { config } from "dotenv";

import { db } from "../db";
import { subscriptionPlans } from "../db/schema";

config();

async function seedBilling() {
  console.log("🌱 Seeding billing tables...");

  try {
    // Clear existing plans
    await db.delete(subscriptionPlans);
    
    // Insert default subscription plans
    const plans = [
      {
        id: "free",
        name: "Free",
        description: "Perfect for getting started with AI-powered project planning",
        priceMonthly: 0,
        priceYearly: 0,
        stripePriceMonthly: null,
        stripePriceYearly: null,
        features: {
          generations: 5,
          projects: 3,
          agents: ["analyzer", "business_analysis"],
          export_formats: ["markdown"],
          support: "community"
        },
        limits: {
          monthly_tokens: 50000,
          monthly_generations: 5,
          max_projects: 3,
          max_team_members: 1
        },
        sortOrder: 1,
      },
      {
        id: "starter",
        name: "Starter",
        description: "Ideal for individuals and small teams building projects",
        priceMonthly: 1900, // $19.00
        priceYearly: 19000, // $190.00 (17% savings)
        stripePriceMonthly: null, // Set these to real Stripe price IDs in production
        stripePriceYearly: null,
        features: {
          generations: 50,
          projects: 15,
          agents: ["analyzer", "business_analysis", "prd", "user_stories", "architecture"],
          export_formats: ["markdown", "pdf"],
          support: "email"
        },
        limits: {
          monthly_tokens: 500000,
          monthly_generations: 50,
          max_projects: 15,
          max_team_members: 3
        },
        sortOrder: 2,
      },
      {
        id: "professional",
        name: "Professional",
        description: "Advanced features for growing teams and complex projects",
        priceMonthly: 4900, // $49.00
        priceYearly: 49000, // $490.00 (17% savings)
        stripePriceMonthly: null,
        stripePriceYearly: null,
        features: {
          generations: 200,
          projects: 50,
          agents: "all",
          export_formats: ["markdown", "pdf", "json"],
          support: "priority",
          api_access: true
        },
        limits: {
          monthly_tokens: 2000000,
          monthly_generations: 200,
          max_projects: 50,
          max_team_members: 10
        },
        sortOrder: 3,
      },
      {
        id: "enterprise",
        name: "Enterprise",
        description: "Custom solutions for large organizations with dedicated support",
        priceMonthly: 9900, // $99.00
        priceYearly: 99000, // $990.00 (17% savings)
        stripePriceMonthly: null,
        stripePriceYearly: null,
        features: {
          generations: "unlimited",
          projects: "unlimited",
          agents: "all",
          export_formats: "all",
          support: "dedicated",
          api_access: true,
          sso: true,
          custom_agents: true
        },
        limits: {
          monthly_tokens: 10000000,
          monthly_generations: 1000,
          max_projects: 200,
          max_team_members: 50
        },
        sortOrder: 4,
      },
    ];

    await db.insert(subscriptionPlans).values(plans as any);

    console.log("✅ Billing tables seeded successfully!");
    console.log(`📊 Created ${plans.length} subscription plans`);
    
    // Log the created plans
    plans.forEach(plan => {
      console.log(`  - ${plan.name}: $${plan.priceMonthly/100}/mo`);
    });

  } catch (error) {
    console.error("❌ Failed to seed billing tables:", error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  seedBilling()
    .then(() => {
      console.log("🎉 Seeding completed!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Seeding failed:", error);
      process.exit(1);
    });
}

export { seedBilling };