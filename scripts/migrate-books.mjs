import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error('❌ MONGODB_URI not found in .env');
  process.exit(1);
}

const UPDATES = [
  { isbn: '9780141439518', title: 'Pride and Prejudice', category: 'Romance', coverImageUrl: 'https://covers.openlibrary.org/b/isbn/9780141439518-L.jpg' },
  { isbn: '9780141439471', title: 'Frankenstein', category: 'Science Fiction', coverImageUrl: 'https://covers.openlibrary.org/b/isbn/9780141439471-L.jpg' },
  { isbn: '9780141439761', title: "Alice's Adventures in Wonderland", category: "Children's Fiction", coverImageUrl: 'https://covers.openlibrary.org/b/isbn/9780141439761-L.jpg' },
  { isbn: '9780140439076', title: 'The Adventures of Sherlock Holmes', category: 'Mystery & Crime', coverImageUrl: 'https://covers.openlibrary.org/b/isbn/9780140439076-L.jpg' },
  { isbn: '9780141439846', title: 'Dracula', category: 'Classic Literature', coverImageUrl: 'https://covers.openlibrary.org/b/isbn/9780141439846-L.jpg' },
  { isbn: '9780141439976', title: 'The Time Machine', category: 'Science Fiction', coverImageUrl: 'https://covers.openlibrary.org/b/isbn/9780141439976-L.jpg' },
];

async function main() {
  console.log('🔌 Connecting to MongoDB...');
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected');

  const collection = mongoose.connection.db.collection('books');
  const now = new Date();

  console.log('\n📚 Updating books...');
  for (const u of UPDATES) {
    const res = await collection.updateOne(
      { isbn: u.isbn },
      { $set: { category: u.category, coverImageUrl: u.coverImageUrl, updatedAt: now } }
    );
    const status = res.matchedCount === 0 ? '⚠️ not found' : res.modifiedCount === 1 ? '✅ updated' : '⏭️ unchanged';
    console.log(`  ${status} · ${u.title} → ${u.category}`);
  }

  console.log('\n🗑️  Cleaning up "jk" book...');
  const delRes = await collection.deleteMany({
    $or: [
      { title: { $regex: '^jk$', $options: 'i' } },
      { author: { $regex: '^jk$', $options: 'i' } },
      { isbn: { $regex: '^jk$', $options: 'i' } },
    ],
  });
  console.log(`  🗑️  Deleted: ${delRes.deletedCount}`);

  console.log('\n📊 Final book list:');
  const books = await collection.find({}, { projection: { title: 1, category: 1 } }).toArray();
  for (const b of books) console.log(`  · ${b.title} — ${b.category}`);

  console.log('\n📂 Categories:');
  const cats = await collection.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]).toArray();
  for (const c of cats) console.log(`  · ${c._id} — ${c.count} book${c.count === 1 ? '' : 's'}`);

  await mongoose.disconnect();
  console.log('\n✅ Done.');
}

main().catch((err) => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});
