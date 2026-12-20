/**
 * Seed demo content for 3W Social.
 *
 * Usage:
 *   npm run seed            # create demo users + posts (skips posts if
 *                           # demo posts already exist)
 *   npm run seed -- --force # delete existing demo posts and reseed them
 *
 * Demo accounts: aarav.codes, meera.frames, kabir.eats (*@example.com).
 * Set SEED_DEMO_PASSWORD (>=12 chars) in env; never use a known password in prod.
 *
 * Requires MONGODB_URI in backend/.env (see .env.example).
 */
require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const connectDB = require('./config/db');
const User = require('./models/User');
const Post = require('./models/Post');
const Follow = require('./models/Follow');

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD;
if (!DEMO_PASSWORD || DEMO_PASSWORD.length < 12) {
  console.error('Set SEED_DEMO_PASSWORD (at least 12 characters) before seeding.');
  process.exit(1);
}

const DEMO_USERS = [
  {
    username: 'aarav.codes',
    email: 'aarav@example.com',
    displayName: 'Aarav Sharma',
    bio: 'Building full-stack web apps with React, Node, and MongoDB. Coffee & trail walks.',
    location: 'Bengaluru, India',
    website: 'https://github.com/panvenaidu/Mini-Socal-app',
  },
  {
    username: 'meera.frames',
    email: 'meera@example.com',
    displayName: 'Meera Nair',
    bio: 'Early mornings, mountain fog, and quiet landscapes. Chasing natural light.',
    location: 'Munnar, India',
    website: '',
  },
  {
    username: 'kabir.eats',
    email: 'kabir@example.com',
    displayName: 'Kabir Mehta',
    bio: 'Slow breakfasts, strong coffee, and weekend grill nights with the crew.',
    location: 'Hyderabad, India',
    website: '',
  },
];

const DEMO_LIKERS = [
  'isha.reads','rohan.runs','sana.sketches','vikram.views','ananya.eats',
  'dev.builds','priya.plants','arjun.frames','kavya.codes','nikhil.notes',
  'tara.travels','manav.music','ria.rides','aditi.arts','suraj.stories',
].map((username) => ({ username, email: `${username}@example.com` }));

function unsplash(photoId) {
  return `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=1080&q=80`;
}

function minutesAgo(minutes) {
  return new Date(Date.now() - minutes * 60 * 1000);
}

const ALL_DEMO_USERS = [...DEMO_USERS, ...DEMO_LIKERS];
const likers = (count, author) =>
  ALL_DEMO_USERS.filter((u) => u.username !== author)
    .slice(0, count)
    .map((u) => u.username);

// author/likes/comments reference demo usernames; resolved to user docs below.
const DEMO_POSTS = [
  {
    author: 'meera.frames',
    text: 'Chased the light up the ridge this morning. Worth every step. 🏔️',
    image: unsplash('photo-1506905925346-21bda4d32df4'),
    likes: likers(14, 'meera.frames'),
    comments: [
      { user: 'kabir.eats', text: 'This view never gets old. Where is this?' },
      { user: 'aarav.codes', text: 'Wallpaper material, honestly.' },
    ],
    createdAt: minutesAgo(15),
  },
  {
    author: 'kabir.eats',
    text: 'Sunday done right: slow breakfast, strong coffee, zero plans. ☕',
    image: unsplash('photo-1495474472287-4d71bcdd2085'),
    likes: likers(6, 'kabir.eats'),
    comments: [
      { user: 'meera.frames', text: 'That latte art though 👀' },
    ],
    createdAt: minutesAgo(60),
  },
  {
    author: 'aarav.codes',
    text: 'Shipped my first full-stack app today. Auth, feed, likes, comments — the whole thing. Small win, big feeling. 🚀',
    image: '',
    likes: likers(18, 'aarav.codes'),
    comments: [
      { user: 'meera.frames', text: 'Congrats! Demo link when?' },
      { user: 'kabir.eats', text: 'Proud of you. Celebratory biryani on me.' },
    ],
    createdAt: minutesAgo(240),
  },
  {
    author: 'meera.frames',
    text: 'Fog rolling over the hills at dawn. Some mornings the camera does all the work.',
    image: unsplash('photo-1470071459604-3b5ec3a7fe05'),
    likes: likers(3, 'meera.frames'),
    comments: [
      { user: 'isha.reads', text: 'That fog layer is unreal.' },
      { user: 'rohan.runs', text: 'Early mornings hit different up there.' },
    ],
    createdAt: minutesAgo(540),
  },
  {
    author: 'kabir.eats',
    text: 'Tried making a proper grain bowl at home. Verdict: restaurant quality, home effort. Recipe in comments if anyone wants it.',
    image: unsplash('photo-1512621776951-a57141f2eefd'),
    likes: likers(9, 'kabir.eats'),
    comments: [
      { user: 'aarav.codes', text: 'Yes please, drop the recipe.' },
    ],
    createdAt: minutesAgo(1440),
  },
  {
    author: 'aarav.codes',
    text: 'Forest walks > debugging sessions. Recharged and ready for the week. 🌲',
    image: unsplash('photo-1441974231531-c6227db76b6e'),
    likes: likers(12, 'aarav.codes'),
    comments: [
      { user: 'kabir.eats', text: 'Take me next time.' },
    ],
    createdAt: minutesAgo(2160),
  },
  {
    author: 'kabir.eats',
    text: 'Grill night with the crew. Charred, smoky, perfect. 🔥',
    image: unsplash('photo-1555939594-58d7cb561ad1'),
    likes: likers(5, 'kabir.eats'),
    comments: [
      { user: 'meera.frames', text: 'I can almost smell this photo.' },
      { user: 'aarav.codes', text: 'Save me a plate next time.' },
    ],
    createdAt: minutesAgo(2880),
  },
  {
    author: 'meera.frames',
    text: 'Golden hour over the lake. No filter needed when nature shows off like this.',
    image: unsplash('photo-1501785888041-af3ef285b470'),
    likes: likers(2, 'meera.frames'),
    comments: [],
    createdAt: minutesAgo(4320),
  },
];

async function findOrCreateDemoUsers() {
  const usersByUsername = {};

  for (const demo of ALL_DEMO_USERS) {
    let user = await User.findOne({
      $or: [
        { email: demo.email },
        { usernameLower: demo.username.toLowerCase() },
      ],
    });

    if (user) {
      let changed = false;
      for (const field of ['displayName', 'bio', 'location', 'website']) {
        if (demo[field] && !user[field]) {
          user[field] = demo[field];
          changed = true;
        }
      }
      if (changed) await user.save();
      console.log(`Demo user exists: ${user.username} (${user.email})`);
    } else {
      user = await User.create({
        username: demo.username,
        email: demo.email,
        displayName: demo.displayName || '',
        bio: demo.bio || '',
        location: demo.location || '',
        website: demo.website || '',
        password: await bcrypt.hash(DEMO_PASSWORD, 10),
      });
      console.log(`Created demo user: ${user.username} (${user.email})`);
    }

    usersByUsername[demo.username] = user;
  }

  return usersByUsername;
}

async function seed() {
  const force = process.argv.includes('--force');

  await connectDB();

  const usersByUsername = await findOrCreateDemoUsers();
  const demoAuthorIds = Object.values(usersByUsername).map((u) => u._id);

  const existingCount = await Post.countDocuments({
    author: { $in: demoAuthorIds },
  });

  if (existingCount > 0 && !force) {
    console.log(
      `${existingCount} demo post(s) already exist — skipping post seed. ` +
        'Run with --force to delete and reseed them.'
    );
    return;
  }

  if (existingCount > 0 && force) {
    const { deletedCount } = await Post.deleteMany({
      author: { $in: demoAuthorIds },
    });
    console.log(`Deleted ${deletedCount} existing demo post(s).`);
  }

  const posts = DEMO_POSTS.map((demo) => {
    const author = usersByUsername[demo.author];
    return {
      author: author._id,
      username: author.username,
      text: demo.text,
      image: demo.image,
      likes: demo.likes.map((username) => usersByUsername[username]._id),
      comments: demo.comments.map((comment) => ({
        user: usersByUsername[comment.user]._id,
        username: usersByUsername[comment.user].username,
        text: comment.text,
      })),
      createdAt: demo.createdAt,
      updatedAt: demo.createdAt,
    };
  });

  const inserted = await Post.insertMany(posts);
  console.log(`Inserted ${inserted.length} demo post(s).`);

  // Seed mutual demo follow edges idempotently.
  const followPairs = [
    ['aarav.codes', 'meera.frames'],
    ['aarav.codes', 'kabir.eats'],
    ['meera.frames', 'kabir.eats'],
    ['meera.frames', 'aarav.codes'],
    ['kabir.eats', 'meera.frames'],
  ];
  for (const [from, to] of followPairs) {
    const follower = usersByUsername[from];
    const target = usersByUsername[to];
    if (!follower || !target) continue;
    await Follow.updateOne(
      { follower: follower._id, targetUsernameLower: target.username.toLowerCase() },
      {
        $setOnInsert: {
          follower: follower._id,
          followerUsername: follower.username,
          targetUsername: target.username,
          targetUsernameLower: target.username.toLowerCase(),
          targetUser: target._id,
        },
      },
      { upsert: true }
    );
  }
  console.log(`Ensured ${followPairs.length} demo follow edge(s).`);

  console.log(
    `Demo login: ${DEMO_USERS[0].email} / ${DEMO_PASSWORD} ` +
      '(same password for all demo users)'
  );
}

seed()
  .then(async () => {
    await mongoose.disconnect();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('Seed failed:', err);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  });
