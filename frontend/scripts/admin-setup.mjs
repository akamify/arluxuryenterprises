import nextEnv from '@next/env';
const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());
const { connectDatabase, closeDatabase } = await import('../server/db.mjs');
try {
  if (!process.env.ADMIN_SETUP_EMAIL || !process.env.ADMIN_SETUP_PASSWORD) throw Error('Set ADMIN_SETUP_EMAIL and ADMIN_SETUP_PASSWORD in frontend/.env.');
  if ((process.env.ADMIN_SESSION_SECRET || '').length < 32 || (process.env.OTP_SECRET || '').length < 32) throw Error('Configure independent ADMIN_SESSION_SECRET and OTP_SECRET values, at least 32 characters each.');
  const { default: Admin } = await import('../server/model/admin.model.js');
  const { hashAdminPassword, validateAdminPassword } = await import('../server/utils/adminPassword.js');
  const validation = validateAdminPassword(process.env.ADMIN_SETUP_PASSWORD);
  if (validation) throw Error(validation);
  await connectDatabase();
  const email = process.env.ADMIN_SETUP_EMAIL.trim().toLowerCase();
  if (await Admin.exists({ email })) console.log('Admin already exists; credentials were not changed.');
  else {
    await Admin.create({ email, name: process.env.ADMIN_SETUP_NAME || 'Store Administrator', ...hashAdminPassword(process.env.ADMIN_SETUP_PASSWORD), role: 'SUPER_ADMIN', status: 'ACTIVE' });
    console.log('Initial administrator created.');
  }
  if (process.argv.includes('--seed-combo')) {
    const { default: Product } = await import('../server/model/product.model.js');
    const { getNextSequence } = await import('../server/model/counter.model.js');
    if (!await Product.exists({ sku: 'AR-CLEAN-COMBO' })) await Product.create({ product_id: await getNextSequence('product_id'), sku: 'AR-CLEAN-COMBO', name: 'AR CLEAN Home Cleaning Combo Pack', title: 'AR CLEAN Home Cleaning Combo Pack', price: 299, selling_price: 299, quantity: 0, status: 'draft', description: 'Floor Cleaner Concentrate 100 ml, Glass Cleaner 250 ml, Dish Wash Liquid 250 ml and Toilet Cleaner 250 ml.', product_image: ['/images/ar-clean-pack-800.webp'] });
    console.log('Combo draft ready. Review it, enter actual stock and publish from Products.');
  }
  const mongoose = (await import('mongoose')).default;
  await import('../server/dispatch.mjs');
  for (const model of Object.values(mongoose.models)) await model.createIndexes();
  console.log('Database indexes checked. Start Next.js with npm run dev.');
} catch (error) { console.error(error.message); process.exitCode = 1; }
finally { await closeDatabase(); }
