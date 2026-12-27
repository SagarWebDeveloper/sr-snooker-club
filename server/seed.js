require('dotenv').config();
const dns = require('dns');
const mongoose = require('mongoose');
const Admin = require('./models/Admin');
const Branch = require('./models/Branch');
const Player = require('./models/Player');

if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(','));

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const email = (process.env.ADMIN_EMAIL || '').toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env first');
    process.exit(1);
  }

  if (!(await Admin.findOne({ email }))) {
    await Admin.create({ name: 'Owner', email, password, role: 'admin' });
    console.log('Admin created:', email);
  } else {
    console.log('Admin already exists, skipped');
  }

  if ((await Branch.countDocuments()) === 0) {
    await Branch.insertMany([
      {
        name: 'SR Snooker Club - Branch 1',
        slug: 'branch-1',
        address: 'PLACEHOLDER address - update from Admin > Branches',
        phone: '+91 00000 00000',
        whatsapp: '910000000000',
        openingHours: '10:00 AM - 11:00 PM',
        snookerTables: 6,
        poolTables: 4,
        description: 'Sample branch. Replace with real details.'
      },
      {
        name: 'SR Snooker Club - Branch 2',
        slug: 'branch-2',
        address: 'PLACEHOLDER address - update from Admin > Branches',
        phone: '+91 00000 00001',
        whatsapp: '910000000001',
        openingHours: '11:00 AM - 11:00 PM',
        snookerTables: 4,
        poolTables: 2,
        description: 'Sample branch. Replace with real details.'
      },
      {
        name: 'SR Snooker Club - Branch 3',
        slug: 'branch-3',
        address: 'PLACEHOLDER address - update from Admin > Branches',
        phone: '+91 00000 00002',
        whatsapp: '910000000002',
        openingHours: '9:00 AM - 12:00 AM',
        snookerTables: 8,
        poolTables: 0,
        description: 'Sample branch. Replace with real details.'
      }
    ]);
    console.log('Sample branches inserted');
  } else {
    console.log('Branches already exist, skipped');
  }

  if ((await Player.countDocuments()) === 0) {
    await Player.insertMany([
      {
        name: 'Arjun Mehta',
        category: 'champion',
        title: 'Club Champion 2024 & 2025',
        photo: 'https://images.pexels.com/photos/17467094/pexels-photo-17467094/free-photo-of-a-man-playing-snooker.jpeg?auto=compress&cs=tinysrgb&w=800',
        trophies: 12,
        highestBreak: 138,
        matchesWon: 94,
        bio: 'Known for his calm end-game and razor-sharp potting, Arjun has held the club title for two consecutive seasons.',
        quote: 'The table never lies. Put in the hours and it gives them back when it matters most.'
      },
      {
        name: 'Vikram Desai',
        category: 'champion',
        title: 'Master Break Champion',
        photo: 'https://images.pexels.com/photos/17467095/pexels-photo-17467095/free-photo-of-elegant-man-playing-billiard.jpeg?auto=compress&cs=tinysrgb&w=800',
        trophies: 8,
        highestBreak: 147,
        matchesWon: 81,
        bio: 'A powerhouse long-potter and the holder of the club record maximum break, Vikram leads the Friday league table.',
        quote: 'Confidence comes from preparation, not luck.'
      },
      {
        name: 'Kabir Malhotra',
        category: 'champion',
        title: 'Junior Champion 2025',
        photo: 'https://images.pexels.com/photos/19554769/pexels-photo-19554769/free-photo-of-man-playing-billiards-in-a-bar.jpeg?auto=compress&cs=tinysrgb&w=800',
        trophies: 5,
        highestBreak: 112,
        matchesWon: 63,
        bio: 'The rising star of the club, Kabir trained under the senior squad before taking the junior crown in his debut year.',
        quote: 'Every match against the seniors made me sharper.'
      },
      {
        name: 'Rohan Kapoor',
        category: 'champion',
        title: 'League Cup Winner',
        photo: 'https://images.pexels.com/photos/13036103/pexels-photo-13036103.jpeg?auto=compress&cs=tinysrgb&w=800',
        trophies: 6,
        highestBreak: 121,
        matchesWon: 76,
        bio: 'A tactical player famous for ironclad safety play and comeback wins in deciding frames.',
        quote: 'Win the safety battle and the frame follows.'
      },
      {
        name: 'Siddharth Rao',
        category: 'player',
        title: 'Power Breaks',
        rank: 'A-Grade',
        photo: 'https://images.pexels.com/photos/5055269/pexels-photo-5055269.jpeg?auto=compress&cs=tinysrgb&w=800',
        highestBreak: 115,
        matchesWon: 54,
        bio: 'Aggressive open-frame player who loves building big breaks from the first red.'
      },
      {
        name: 'Aditya Nair',
        category: 'player',
        title: 'Safety & Tactics',
        rank: 'A-Grade',
        photo: 'https://images.pexels.com/photos/5055749/pexels-photo-5055749.jpeg?auto=compress&cs=tinysrgb&w=800',
        highestBreak: 104,
        matchesWon: 49,
        bio: 'Patient, calculated and tough to break down under pressure.'
      },
      {
        name: 'Neel Joshi',
        category: 'player',
        title: 'Snooker Specialist',
        rank: 'B-Grade',
        photo: 'https://images.pexels.com/photos/13036109/pexels-photo-13036109.jpeg?auto=compress&cs=tinysrgb&w=800',
        highestBreak: 98,
        matchesWon: 41,
        bio: 'Escapes tight snookers with touch and composure rarely seen at his level.'
      },
      {
        name: 'Devansh Sethi',
        category: 'player',
        title: 'Long Potting',
        rank: 'B-Grade',
        photo: 'https://images.pexels.com/photos/6253988/pexels-photo-6253988.jpeg?auto=compress&cs=tinysrgb&w=800',
        highestBreak: 92,
        matchesWon: 37,
        bio: 'Fearless with the long cue and a regular in the weekend knockouts.'
      },
      {
        name: 'Karan Bhatia',
        category: 'player',
        title: 'All-Round',
        rank: 'A-Grade',
        photo: 'https://images.pexels.com/photos/17467095/pexels-photo-17467095/free-photo-of-elegant-man-playing-billiard.jpeg?auto=compress&cs=tinysrgb&w=800',
        highestBreak: 108,
        matchesWon: 52,
        bio: 'Balanced game with dependable potting and smart cue-ball control.'
      },
      {
        name: 'Ishaan Gupta',
        category: 'player',
        title: 'Rising Talent',
        rank: 'C-Grade',
        photo: 'https://images.pexels.com/photos/19554769/pexels-photo-19554769/free-photo-of-man-playing-billiards-in-a-bar.jpeg?auto=compress&cs=tinysrgb&w=800',
        highestBreak: 76,
        matchesWon: 24,
        bio: 'Fast-improving regular who trains twice a week and never misses a league night.'
      }
    ]);
    console.log('Sample players inserted');
  } else {
    console.log('Players already exist, skipped');
  }

  await mongoose.disconnect();
  console.log('Seed complete');
})().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
