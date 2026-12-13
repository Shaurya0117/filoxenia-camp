const prisma = require('../src/config/db');
const bcrypt = require('bcrypt');

async function seedDemo() {
  console.log('Seeding realistic Filoxenia demo data...');

  const salt = await bcrypt.genSalt(10);
  const demoPassHash = await bcrypt.hash(
    process.env.DEMO_USER_PASSWORD || 'FiloxeniaDemo2026!',
    salt
  );

  // 1. Ensure Demo Users exist
  const usersSpec = [
    { name: 'Elena Papadopoulos', email: 'demo-parent@filoxenia.com', role: 'parent' },
    { name: 'Nikos Nikolaidis', email: 'demo-admin@filoxenia.com', role: 'admin' },
    { name: 'Maria Georgiou', email: 'demo-staff@filoxenia.com', role: 'staff' },
  ];

  const usersByEmail = {};
  for (const u of usersSpec) {
    let found = await prisma.user.findUnique({ where: { email: u.email } });
    if (!found) {
      found = await prisma.user.create({
        data: {
          name: u.name,
          email: u.email,
          password_hash: demoPassHash,
          role: u.role,
          is_active: true,
        },
      });
    }
    usersByEmail[u.email] = found;
  }

  const adminUser = usersByEmail['demo-admin@filoxenia.com'];
  const staffUser = usersByEmail['demo-staff@filoxenia.com'];

  // 2. Fetch or ensure Periods
  const periods = await prisma.period.findMany({ orderBy: { id: 'asc' } });
  const julyPeriod = periods.find((p) => p.name.includes('July')) || periods[0];
  const augPeriod = periods.find((p) => p.name.includes('August')) || periods[1] || periods[0];

  if (!julyPeriod) {
    console.log('No periods found in database; create periods first.');
    return;
  }

  // 3. Ensure Realistic Cabin Groups exist
  const groupSpecs = [
    {
      period_id: julyPeriod.id,
      group_number: 101,
      leader_name: 'Maria Georgiou (Olive Grove)',
      assistants: JSON.stringify(['Andreas Dimitriou']),
    },
    {
      period_id: julyPeriod.id,
      group_number: 102,
      leader_name: 'Petros Alexiou (Aegean Breeze)',
      assistants: JSON.stringify(['Ioanna Vasileiou']),
    },
    {
      period_id: augPeriod.id,
      group_number: 103,
      leader_name: 'Elena Nikolakopoulou (Pine Ridge)',
      assistants: JSON.stringify(['Nikos Stavrou']),
    },
  ];

  const groups = [];
  for (const g of groupSpecs) {
    let found = await prisma.group.findFirst({
      where: { group_number: g.group_number, period_id: g.period_id },
    });
    if (!found) {
      found = await prisma.group.create({ data: g });
    }
    groups.push(found);
  }

  // 4. Ensure Realistic Campers & Registrations exist
  const camperSpecs = [
    {
      first_name: 'Sofia',
      last_name: 'Papadopoulos',
      dob: new Date('2015-05-14T00:00:00.000Z'),
      gender: 'Girl',
      address: '14 Plateia Eleftherias, Thessaloniki',
      father_name: 'Giorgos Papadopoulos',
      mother_name: 'Elena Papadopoulos',
      contact_phone: '+30 694 555 0112',
      contact_email: 'demo-parent@filoxenia.com',
      period: julyPeriod,
      regCode: 'FX-2026-0101',
      group: groups[0],
      med: {
        status: 'doctor_reviewed',
        allergies: 'None',
        conditions: '[]',
        medications: 'None',
        emergency_contact: 'Elena Papadopoulos',
        emergency_phone: '+30 694 555 0112',
      },
      paymentAmount: julyPeriod.price,
      apyNumber: 'APY-2026-1042',
    },
    {
      first_name: 'Lukas',
      last_name: 'Papadopoulos',
      dob: new Date('2013-09-22T00:00:00.000Z'),
      gender: 'Boy',
      address: '14 Plateia Eleftherias, Thessaloniki',
      father_name: 'Giorgos Papadopoulos',
      mother_name: 'Elena Papadopoulos',
      contact_phone: '+30 694 555 0112',
      contact_email: 'demo-parent@filoxenia.com',
      period: augPeriod,
      regCode: 'FX-2026-0102',
      group: groups[1],
      med: {
        status: 'parent_submitted',
        allergies: 'Mild spring pollen',
        conditions: JSON.stringify(['Seasonal allergy']),
        medications: 'Cetirizine 5mg as needed',
        emergency_contact: 'Elena Papadopoulos',
        emergency_phone: '+30 694 555 0112',
      },
      paymentAmount: 120,
      apyNumber: 'APY-2026-1043',
    },
    {
      first_name: 'Eleni',
      last_name: 'Kosta',
      dob: new Date('2014-03-08T00:00:00.000Z'),
      gender: 'Girl',
      address: '89 Mitropoleos St, Athens',
      father_name: 'Dimitris Kosta',
      mother_name: 'Anna Kosta',
      contact_phone: '+30 697 555 0194',
      contact_email: 'kosta@example.gr',
      period: julyPeriod,
      regCode: 'FX-2026-0103',
      group: groups[0],
      med: {
        status: 'parent_submitted',
        allergies: 'Peanuts (carry EpiPen)',
        conditions: JSON.stringify(['Nut Allergy']),
        medications: 'EpiPen Jr',
        emergency_contact: 'Anna Kosta',
        emergency_phone: '+30 697 555 0194',
      },
      paymentAmount: 150,
      apyNumber: 'APY-2026-1044',
    },
  ];

  const createdCampers = [];
  for (const spec of camperSpecs) {
    let camper = await prisma.camper.findFirst({
      where: {
        first_name: spec.first_name,
        last_name: spec.last_name,
        contact_email: spec.contact_email,
      },
    });
    if (!camper) {
      camper = await prisma.camper.create({
        data: {
          first_name: spec.first_name,
          last_name: spec.last_name,
          dob: spec.dob,
          gender: spec.gender,
          address: spec.address,
          father_name: spec.father_name,
          mother_name: spec.mother_name,
          contact_phone: spec.contact_phone,
          contact_email: spec.contact_email,
        },
      });
    }
    createdCampers.push(camper);

    let reg = await prisma.registration.findUnique({ where: { registration_code: spec.regCode } });
    if (!reg) {
      reg = await prisma.registration.findFirst({
        where: { camper_id: camper.id, period_id: spec.period.id },
      });
    }
    if (!reg) {
      reg = await prisma.registration.create({
        data: {
          camper_id: camper.id,
          period_id: spec.period.id,
          overnight_type: 'camp',
          status: 'enrolled',
          registration_code: spec.regCode,
        },
      });
    }

    // Group membership
    const memberExists = await prisma.groupMember.findFirst({
      where: { group_id: spec.group.id, camper_id: camper.id },
    });
    if (!memberExists) {
      await prisma.groupMember.create({
        data: { group_id: spec.group.id, camper_id: camper.id },
      });
    }

    // Medical record
    const medExists = await prisma.medicalRecord.findFirst({ where: { camper_id: camper.id } });
    if (!medExists) {
      await prisma.medicalRecord.create({
        data: {
          camper_id: camper.id,
          status: spec.med.status,
          allergies: spec.med.allergies,
          conditions: spec.med.conditions,
          medications: spec.med.medications,
          emergency_contact: spec.med.emergency_contact,
          emergency_phone: spec.med.emergency_phone,
          submitted_at: new Date(),
        },
      });
    }

    // Payment & Invoice
    const payExists = await prisma.payment.findFirst({ where: { registration_id: reg.id } });
    if (!payExists) {
      await prisma.payment.create({
        data: {
          registration_id: reg.id,
          amount: spec.paymentAmount,
          payment_date: new Date('2026-06-15T10:00:00.000Z'),
          method: 'card',
          note: `${spec.period.name} installment`,
          recorded_by: adminUser.id,
        },
      });
    }

    const invExists = await prisma.invoice.findFirst({ where: { registration_id: reg.id } });
    if (!invExists) {
      await prisma.invoice.create({
        data: {
          registration_id: reg.id,
          amount: spec.paymentAmount,
          status: 'issued',
          issued_at: new Date('2026-06-15T10:00:00.000Z'),
          due_date: new Date('2026-07-01T10:00:00.000Z'),
          apy_number: spec.apyNumber,
        },
      });
    }
  }

  // 5. Ensure Realistic Staff Directory exists
  const staffSpecs = [
    {
      name: 'Maria Georgiou',
      role_title: 'Senior Camp Counselor',
      phone: '+30 698 555 0210',
      background_check: true,
      ministry_statement: true,
      health_check: true,
      active: true,
    },
    {
      name: 'Petros Alexiou',
      role_title: 'Waterfront Lifeguard',
      phone: '+30 698 555 0244',
      background_check: true,
      ministry_statement: true,
      health_check: true,
      active: true,
    },
    {
      name: 'Dr. Konstantinos Vellis',
      role_title: 'Camp Infirmary Physician',
      phone: '+30 698 555 0311',
      background_check: true,
      ministry_statement: true,
      health_check: true,
      active: true,
    },
    {
      name: 'Elena Nikolakopoulou',
      role_title: 'Mountain Trail Guide',
      phone: '+30 698 555 0418',
      background_check: true,
      ministry_statement: true,
      health_check: false,
      active: true,
    },
  ];
  for (const s of staffSpecs) {
    const exists = await prisma.staff.findFirst({ where: { name: s.name } });
    if (!exists) {
      await prisma.staff.create({ data: s });
    }
  }

  // 6. Food HACCP, Safety Inspections, Incidents, Notifications
  if ((await prisma.foodLog.count()) === 0) {
    await prisma.foodLog.createMany({
      data: [
        {
          type: 'temperature',
          description: 'Walk-in dairy cooler verified at 3.2°C prior to breakfast.',
          status: 'ok',
          recorded_by: staffUser.id,
        },
        {
          type: 'cleanliness',
          description: 'Aegean dining terrace & prep counters sanitized.',
          status: 'ok',
          recorded_by: staffUser.id,
        },
      ],
    });
  }

  if ((await prisma.safetyCheck.count()) === 0) {
    await prisma.safetyCheck.createMany({
      data: [
        {
          area: 'Olive Grove & Aegean Breeze Cabins',
          status: 'pass',
          notes: 'Smoke detectors, extinguishers, and emergency exit signs verified.',
          inspector_id: adminUser.id,
        },
        {
          area: 'Waterfront Dock & Kayaks',
          status: 'pass',
          notes: 'All youth life vests inspected and accounted for.',
          inspector_id: staffUser.id,
        },
      ],
    });
  }

  if ((await prisma.incident.count()) === 0 && createdCampers[1]) {
    await prisma.incident.create({
      data: {
        camper_id: createdCampers[1].id,
        type: 'medical',
        description: 'Minor ankle scrape during pine trail treasure hunt.',
        action_taken: 'Cleaned with antiseptic, sterile bandage applied, rested 15m.',
        reported_by: staffUser.id,
      },
    });
  }

  if ((await prisma.notification.count()) === 0) {
    await prisma.notification.create({
      data: {
        title: 'Welcome to Filoxenia 2026',
        message: 'Aegean Gulf arrival gates open daily 08:30–11:00. Keep your child’s Check-In QR ready.',
        type: 'broadcast',
        channel: 'dashboard',
        camper_id: null,
      },
    });
  }

  // 7. Daily Activity Feed & Attendance Records
  if ((await prisma.activityPost.count()) === 0) {
    await prisma.activityPost.createMany({
      data: [
        {
          title: 'Morning Kayaking on the Quiet Gulf',
          activity_type: 'waterfront',
          description: 'Group 101 & 102 paddled across the calm cove before lunch, spotting silverfish near the limestone outcrop.',
          group_id: groups[0].id,
          period_id: julyPeriod.id,
          author_id: staffUser.id,
        },
        {
          title: 'Mountainfoot Botanical Sketch Walk',
          activity_type: 'trail',
          description: 'Campers pressed rosemary and wild sage leaves along the lower pine path after afternoon rest.',
          group_id: groups[1].id,
          period_id: julyPeriod.id,
          author_id: staffUser.id,
        },
        {
          title: 'Lantern & Acoustic Campfire Night',
          activity_type: 'campfire',
          description: 'Acoustic guitar sing-along and stargazing above the bay before lights out at 22:00.',
          group_id: groups[0].id,
          period_id: julyPeriod.id,
          author_id: adminUser.id,
        },
      ],
    });
  }

  if ((await prisma.attendanceRecord.count()) === 0 && createdCampers.length >= 2) {
    await prisma.attendanceRecord.createMany({
      data: [
        {
          group_id: groups[0].id,
          camper_id: createdCampers[0].id,
          session_type: 'morning',
          status: 'present',
          notes: 'Kayaking & waterfront safety session',
          recorded_by: staffUser.id,
        },
        {
          group_id: groups[1].id,
          camper_id: createdCampers[1].id,
          session_type: 'morning',
          status: 'activity',
          notes: 'Archery & pine trail orientation',
          recorded_by: staffUser.id,
        },
      ],
    });
  }

  console.log('Seeded realistic Filoxenia demo data successfully!');
}

seedDemo()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
