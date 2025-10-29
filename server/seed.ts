import { storage } from "./storage";

/**
 * Seeds the database with demo data for testing
 */
export async function seedDemoWidget() {
  try {
    // Check if demo user already exists
    const demoUser = await storage.getUserByEmail("demo@example.com");
    
    let userId: string;
    if (!demoUser) {
      // Create demo user
      const user = await storage.createUser("demo@example.com", "demo123456");
      userId = user.id;
      console.log("✓ Demo user created");
    } else {
      userId = demoUser.id;
      console.log("✓ Demo user already exists");
    }

    // Check if demo widget already exists
    const widgets = await storage.getWidgetsByOwner(userId);
    const demoWidget = widgets.find(w => w.slug === "demo-widget");
    
    if (!demoWidget) {
      // Create demo widget with fixed slug and token
      const widget = await storage.createWidget({
        ownerId: userId,
        name: "Demo Widget",
        slug: "demo-widget",
        publicToken: "demo-widget",
        allowedCnaes: [
          "5611201", // Restaurantes e similares
          "5611203", // Lanchonetes, casas de chá, de sucos e similares
          "4721102", // Padaria e confeitaria com predominância de revenda
          "1091101", // Fabricação de produtos de panificação
          "5612100", // Serviços ambulantes de alimentação
        ],
        requireWhatsapp: false,
        requireEmail: true,
      } as any);
      
      console.log(`✓ Demo widget created`);
      console.log(`  Slug: ${widget.slug}`);
      console.log(`  Public Token: ${widget.publicToken}`);
      console.log(`  URL: /widget/${widget.slug}`);
    } else {
      console.log("✓ Demo widget already exists");
      console.log(`  Slug: ${demoWidget.slug}`);
      console.log(`  Public Token: ${demoWidget.publicToken}`);
      console.log(`  URL: /widget/${demoWidget.slug}`);
    }

    console.log("\n🎉 Seed completed successfully!");
  } catch (error) {
    console.error("❌ Seed failed:", error);
    throw error;
  }
}

// Run seed if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedDemoWidget();
}
