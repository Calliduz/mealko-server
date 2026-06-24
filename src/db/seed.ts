import 'dotenv/config';
import crypto from 'crypto';
import { eq } from 'drizzle-orm';
import { db } from './client';
import * as schema from './schema';
import { mockUsers } from '../auth/mockUsers';

async function seed() {
  console.log('🌱 Starting database seeding...');

  try {
    // 0. Seed mock users
    console.log('Seeding mock users...');
    for (const u of mockUsers) {
      const [existingUser] = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.id, u.uid));
      if (!existingUser) {
        await db.insert(schema.users).values({
          id: u.uid,
          email: u.email,
          displayName: u.name,
          defaultHouseholdSize: u.defaultHouseholdSize,
        });
        console.log(`✅ Seeded mock user: ${u.email}`);
      } else {
        console.log(`⚠️ Mock user ${u.email} already exists. Skipping.`);
      }
    }

    // 1. Check if ingredients already exist to prevent duplicate seeding
    const existingIngredients = await db.select().from(schema.ingredients);

    if (existingIngredients.length > 0) {
      console.log(`⚠️ Database already has ${existingIngredients.length} ingredients. Skipping seeding.`);
      return;
    }

    console.log('Seeding built-in ingredients...');

    // Define ingredients with stable UUIDs (or randomly generated ones)
    const ingredientData = [
      { id: crypto.randomUUID(), name: 'Rice', category: 'Grains', isStaple: true, purchaseUnit: 'kg', purchaseUnitConversion: 1000 },
      { id: crypto.randomUUID(), name: 'Chicken Breast', category: 'Proteins', isStaple: false, purchaseUnit: 'kg', purchaseUnitConversion: 1000 },
      { id: crypto.randomUUID(), name: 'Broccoli', category: 'Vegetables', isStaple: false, purchaseUnit: 'g', purchaseUnitConversion: 1 },
      { id: crypto.randomUUID(), name: 'Olive Oil', category: 'Oils & Fats', isStaple: true, purchaseUnit: 'ml', purchaseUnitConversion: 1 },
      { id: crypto.randomUUID(), name: 'Garlic', category: 'Aromatics', isStaple: true, purchaseUnit: 'bulbs', purchaseUnitConversion: 1 },
    ];

    await db.insert(schema.ingredients).values(ingredientData);
    console.log(`✅ Seeded ${ingredientData.length} ingredients.`);

    // Map ingredients by name to easily link them in recipes
    const ingredientMap = new Map(ingredientData.map((ing) => [ing.name, ing.id]));

    console.log('Seeding built-in recipes...');

    const recipeChickenRiceId = crypto.randomUUID();
    const recipeGarlicBroccoliId = crypto.randomUUID();

    const recipeData = [
      {
        id: recipeChickenRiceId,
        name: 'Chicken and Rice Bowl',
        description: 'A simple, healthy, and protein-packed chicken breast and rice bowl with broccoli.',
        instructions: '1. Cook the rice.\n2. Sear the chicken breast in olive oil with minced garlic.\n3. Steam the broccoli.\n4. Combine in a bowl and serve.',
        occasionType: 'everyday' as const,
        defaultYieldServings: 2,
      },
      {
        id: recipeGarlicBroccoliId,
        name: 'Garlic Broccoli',
        description: 'Flavorful sauteed broccoli with garlic and olive oil.',
        instructions: '1. Chop broccoli into florets.\n2. Heat olive oil in a pan, add minced garlic and saute for 1 minute.\n3. Add broccoli and cook until tender-crisp.',
        occasionType: 'everyday' as const,
        defaultYieldServings: 2,
      },
    ];

    await db.insert(schema.recipes).values(recipeData);
    console.log(`✅ Seeded ${recipeData.length} recipes.`);

    console.log('Linking ingredients to recipes...');

    const recipeIngredientsData = [
      // Chicken and Rice Bowl ingredients
      {
        id: crypto.randomUUID(),
        recipeId: recipeChickenRiceId,
        ingredientId: ingredientMap.get('Rice')!,
        baseAmount: 150, // grams
        unit: 'g',
        scalingType: 'linear' as const,
      },
      {
        id: crypto.randomUUID(),
        recipeId: recipeChickenRiceId,
        ingredientId: ingredientMap.get('Chicken Breast')!,
        baseAmount: 300, // grams
        unit: 'g',
        scalingType: 'linear' as const,
      },
      {
        id: crypto.randomUUID(),
        recipeId: recipeChickenRiceId,
        ingredientId: ingredientMap.get('Broccoli')!,
        baseAmount: 100, // grams
        unit: 'g',
        scalingType: 'linear' as const,
      },
      {
        id: crypto.randomUUID(),
        recipeId: recipeChickenRiceId,
        ingredientId: ingredientMap.get('Olive Oil')!,
        baseAmount: 15, // ml
        unit: 'ml',
        scalingType: 'fixed' as const,
      },
      {
        id: crypto.randomUUID(),
        recipeId: recipeChickenRiceId,
        ingredientId: ingredientMap.get('Garlic')!,
        baseAmount: 2, // cloves/bulbs
        unit: 'cloves',
        scalingType: 'fixed' as const,
      },

      // Garlic Broccoli ingredients
      {
        id: crypto.randomUUID(),
        recipeId: recipeGarlicBroccoliId,
        ingredientId: ingredientMap.get('Broccoli')!,
        baseAmount: 200, // grams
        unit: 'g',
        scalingType: 'linear' as const,
      },
      {
        id: crypto.randomUUID(),
        recipeId: recipeGarlicBroccoliId,
        ingredientId: ingredientMap.get('Olive Oil')!,
        baseAmount: 15, // ml
        unit: 'ml',
        scalingType: 'fixed' as const,
      },
      {
        id: crypto.randomUUID(),
        recipeId: recipeGarlicBroccoliId,
        ingredientId: ingredientMap.get('Garlic')!,
        baseAmount: 3, // cloves/bulbs
        unit: 'cloves',
        scalingType: 'fixed' as const,
      },
    ];

    await db.insert(schema.recipeIngredients).values(recipeIngredientsData);
    console.log(`✅ Seeded ${recipeIngredientsData.length} recipe ingredients links.`);

    console.log('🌱 Seeding completed successfully!');
  } catch (error) {
    console.error('❌ Error during seeding:', error);
    process.exit(1);
  }
}

seed();
