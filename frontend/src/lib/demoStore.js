const DEMO_PROFILES = {
  parent: {
    id: 901,
    name: 'Elena Papadopoulos',
    email: 'demo-parent@filoxenia.com',
    role: 'parent',
    isDemo: true,
  },
  admin: {
    id: 902,
    name: 'Nikos Nikolaidis',
    email: 'demo-admin@filoxenia.com',
    role: 'admin',
    isDemo: true,
  },
  staff: {
    id: 903,
    name: 'Maria Georgiou',
    email: 'demo-staff@filoxenia.com',
    role: 'staff',
    isDemo: true,
  },
};

export function getDemoProfile(role) {
  return DEMO_PROFILES[role] || null;
}

const state = {
  nextId: 100,
  periods: [
    {
      id: 1,
      year: 2026,
      name: 'Easter Break 2026',
      age_group: '8–14 yrs',
      gender: 'Co-ed',
      start_date: '2026-04-10T00:00:00.000Z',
      end_date: '2026-04-20T00:00:00.000Z',
      price: 150,
      early_bird_price: 130,
      capacity: 80,
      status: 'active',
    },
    {
      id: 2,
      year: 2026,
      name: 'June 2026',
      age_group: '7–15 yrs',
      gender: 'Co-ed',
      start_date: '2026-06-01T00:00:00.000Z',
      end_date: '2026-06-30T00:00:00.000Z',
      price: 250,
      early_bird_price: 220,
      capacity: 150,
      status: 'active',
    },
    {
      id: 3,
      year: 2026,
      name: 'July 2026',
      age_group: '9–16 yrs',
      gender: 'Co-ed',
      start_date: '2026-07-01T00:00:00.000Z',
      end_date: '2026-07-31T00:00:00.000Z',
      price: 280,
      early_bird_price: 245,
      capacity: 160,
      status: 'active',
    },
    {
      id: 4,
      year: 2026,
      name: 'August 2026',
      age_group: '9–16 yrs',
      gender: 'Co-ed',
      start_date: '2026-08-01T00:00:00.000Z',
      end_date: '2026-08-31T00:00:00.000Z',
      price: 280,
      early_bird_price: 245,
      capacity: 160,
      status: 'active',
    },
    {
      id: 5,
      year: 2026,
      name: 'September 2026',
      age_group: '8–14 yrs',
      gender: 'Co-ed',
      start_date: '2026-09-01T00:00:00.000Z',
      end_date: '2026-09-30T00:00:00.000Z',
      price: 250,
      early_bird_price: 220,
      capacity: 150,
      status: 'active',
    },
  ],
  campers: [
    {
      id: 1,
      first_name: 'Sofia',
      last_name: 'Papadopoulos',
      dob: '2015-05-14T00:00:00.000Z',
      gender: 'Girl',
      contact_phone: '+30 694 555 0112',
      contact_email: 'demo-parent@filoxenia.com',
      group_id: 1,
    },
    {
      id: 2,
      first_name: 'Lukas',
      last_name: 'Papadopoulos',
      dob: '2013-09-22T00:00:00.000Z',
      gender: 'Boy',
      contact_phone: '+30 694 555 0112',
      contact_email: 'demo-parent@filoxenia.com',
      group_id: 2,
    },
    {
      id: 3,
      first_name: 'Eleni',
      last_name: 'Kosta',
      dob: '2014-03-08T00:00:00.000Z',
      gender: 'Girl',
      contact_phone: '+30 697 555 0194',
      contact_email: 'kosta@example.gr',
      group_id: 1,
    },
  ],
  groups: [
    {
      id: 1,
      period_id: 3,
      group_number: 101,
      leader_name: 'Maria Georgiou',
      assistants: JSON.stringify(['Andreas Dimitriou']),
    },
    {
      id: 2,
      period_id: 3,
      group_number: 102,
      leader_name: 'Petros Alexiou',
      assistants: JSON.stringify(['Ioanna Vasileiou']),
    },
  ],
  registrations: [
    {
      id: 1,
      camper_id: 1,
      period_id: 3,
      overnight_type: 'camp',
      status: 'enrolled',
      registration_code: 'FX-2026-0101',
      submitted_at: '2026-05-10T10:00:00.000Z',
    },
    {
      id: 2,
      camper_id: 2,
      period_id: 4,
      overnight_type: 'camp',
      status: 'enrolled',
      registration_code: 'FX-2026-0102',
      submitted_at: '2026-05-12T14:30:00.000Z',
    },
  ],
  medical: [
    {
      id: 1,
      camper_id: 1,
      allergies: 'None',
      conditions: '[]',
      medications: 'None',
      emergency_contact: 'Elena Papadopoulos',
      emergency_phone: '+30 694 555 0112',
      status: 'doctor_reviewed',
      submitted_at: '2026-05-18T09:15:00.000Z',
    },
    {
      id: 2,
      camper_id: 2,
      allergies: 'Mild pollen',
      conditions: '["Seasonal allergy"]',
      medications: 'Cetirizine as needed',
      emergency_contact: 'Elena Papadopoulos',
      emergency_phone: '+30 694 555 0112',
      status: 'parent_submitted',
      submitted_at: '2026-05-19T11:40:00.000Z',
    },
  ],
  payments: [
    {
      id: 1,
      registration_id: 1,
      amount: 245,
      payment_date: '2026-05-11T00:00:00.000Z',
      method: 'card',
      note: 'Early bird July session',
      recorder: { name: 'Nikos Nikolaidis' },
    },
  ],
  invoices: [
    {
      id: 1,
      registration_id: 1,
      amount: 245,
      status: 'issued',
      due_date: '2026-06-01T00:00:00.000Z',
      apy_number: 'APY-2026-1042',
    },
  ],
  checkin: [
    {
      id: 1,
      registration_id: 1,
      event_type: 'arrival',
      scanned_at: '2026-07-01T08:45:00.000Z',
      scanner: { name: 'Maria Georgiou' },
    },
  ],
  food: [
    {
      id: 1,
      type: 'temperature',
      description: 'Main walk-in fridge recorded at 3.4°C before breakfast service',
      status: 'ok',
      date: '2026-07-02T07:00:00.000Z',
      recorder: { id: 903, name: 'Maria Georgiou' },
    },
  ],
  incidents: [
    {
      id: 1,
      camper_id: 2,
      type: 'Medical',
      description: 'Minor knee scrape during pine trail hike; cleaned and bandaged.',
      action_taken: 'Applied antiseptic and sterile dressing.',
      date: '2026-07-03T15:20:00.000Z',
      reporter: { id: 903, name: 'Maria Georgiou' },
    },
  ],
  safety: [
    {
      id: 1,
      area: 'Pine Cabins Sector A',
      status: 'pass',
      notes: 'Monthly extinguisher & smoke alarm check',
      date: '2026-06-28T09:00:00.000Z',
      inspector: { id: 902, name: 'Nikos Nikolaidis' },
    },
  ],
  staff: [
    {
      id: 1,
      name: 'Maria Georgiou',
      role_title: 'Senior Camp Counselor',
      phone: '+30 698 555 0210',
      background_check: true,
      ministry_statement: true,
      health_check: true,
      active: true,
    },
    {
      id: 2,
      name: 'Petros Alexiou',
      role_title: 'Waterfront Instructor',
      phone: '+30 698 555 0244',
      background_check: true,
      ministry_statement: true,
      health_check: true,
      active: true,
    },
  ],
  notifications: [
    {
      id: 1,
      title: 'Welcome to Filoxenia 2026',
      message: 'Summer arrivals open daily from 08:30 at the Aegean Gulf gate.',
      sent_at: '2026-06-25T10:00:00.000Z',
      created_at: '2026-06-25T10:00:00.000Z',
    },
  ],
  activities: [
    {
      id: 1,
      title: 'Morning Kayaking on the Quiet Gulf',
      activity_type: 'waterfront',
      description: 'Group 101 & 102 paddled across the calm cove before lunch.',
      group_id: 1,
      period_id: 3,
      posted_at: '2026-07-02T11:30:00.000Z',
      group: { id: 1, group_number: 101, leader_name: 'Maria Georgiou' },
      author: { name: 'Maria Georgiou', role: 'staff' },
    },
    {
      id: 2,
      title: 'Mountainfoot Botanical Sketch Walk',
      activity_type: 'trail',
      description: 'Campers pressed rosemary and wild sage leaves along the lower pine path.',
      group_id: 2,
      period_id: 3,
      posted_at: '2026-07-02T16:45:00.000Z',
      group: { id: 2, group_number: 102, leader_name: 'Petros Alexiou' },
      author: { name: 'Petros Alexiou', role: 'staff' },
    },
  ],
  attendance: [
    {
      id: 1,
      group_id: 1,
      camper_id: 1,
      date: '2026-07-02T09:00:00.000Z',
      session_type: 'morning',
      status: 'present',
      notes: 'Kayaking & waterfront safety session',
      camper: { id: 1, first_name: 'Sofia', last_name: 'Papadopoulos', contact_email: 'demo-parent@filoxenia.com' },
      group: { id: 1, group_number: 101 },
      recorder: { name: 'Maria Georgiou' },
    },
    {
      id: 2,
      group_id: 2,
      camper_id: 2,
      date: '2026-07-02T09:00:00.000Z',
      session_type: 'morning',
      status: 'activity',
      notes: 'Archery & pine trail orientation',
      camper: { id: 2, first_name: 'Lukas', last_name: 'Papadopoulos', contact_email: 'demo-parent@filoxenia.com' },
      group: { id: 2, group_number: 102 },
      recorder: { name: 'Petros Alexiou' },
    },
  ],
};

function findCamper(id) {
  return state.campers.find((c) => c.id === Number(id)) || null;
}

function findPeriod(id) {
  return state.periods.find((p) => p.id === Number(id)) || null;
}

function hydrateRegistrations() {
  return state.registrations.map((r) => ({
    ...r,
    camper: findCamper(r.camper_id),
    period: findPeriod(r.period_id),
    payments: state.payments.filter((p) => p.registration_id === r.id),
  }));
}

function computeDemoReminders(isParentDemo) {
  const targetCampers = isParentDemo
    ? state.campers.filter((c) => c.contact_email === 'demo-parent@filoxenia.com')
    : state.campers;
  const reminders = [];
  targetCampers.forEach((camper) => {
    const fullName = `${camper.first_name} ${camper.last_name}`.trim();
    const med = state.medical.find((m) => m.camper_id === camper.id);
    if (!med) {
      reminders.push({
        id: `med-missing-${camper.id}`,
        camper_id: camper.id,
        camperName: fullName,
        category: 'medical',
        severity: 'warning',
        title: 'Medical clearance needed',
        message: `${fullName} does not have a medical & allergy form on file yet.`,
      });
    } else if (med.status !== 'doctor_reviewed') {
      reminders.push({
        id: `med-pending-${camper.id}`,
        camper_id: camper.id,
        camperName: fullName,
        category: 'medical',
        severity: 'info',
        title: 'Medical form awaiting doctor review',
        message: `${fullName}'s health form was submitted and is queued for camp doctor clearance.`,
      });
    }

    const activeRegs = state.registrations.filter(
      (r) => r.camper_id === camper.id && r.status === 'enrolled'
    );
    let totalDue = 0;
    let totalPaid = 0;
    activeRegs.forEach((r) => {
      const period = findPeriod(r.period_id);
      if (period?.price) totalDue += parseFloat(period.price);
      state.payments
        .filter((p) => p.registration_id === r.id)
        .forEach((p) => {
          totalPaid += parseFloat(p.amount);
        });
    });
    const balance = Math.max(0, totalDue - totalPaid);
    if (balance > 0) {
      reminders.push({
        id: `pay-due-${camper.id}`,
        camper_id: camper.id,
        camperName: fullName,
        category: 'payment',
        severity: 'warning',
        amount: balance,
        title: 'Session fee balance reminder',
        message: `${fullName} has €${balance.toFixed(0)} remaining toward 2026 camp tuition.`,
      });
    }
  });
  return reminders;
}

export async function handleDemoRequest(config) {
  const method = (config.method || 'get').toLowerCase();
  const rawUrl = config.url || '';
  const path = rawUrl.split('?')[0];
  const queryString = rawUrl.includes('?') ? rawUrl.split('?')[1] : '';
  const params = new URLSearchParams(queryString);
  const body = typeof config.data === 'string' && config.data ? JSON.parse(config.data) : (config.data || {});
  const activeRole = (typeof localStorage !== 'undefined' && localStorage.getItem('filoxenia_demo_role')) || '';
  const isParentDemo = activeRole === 'parent';

  const ok = (data, status = 200) => ({
    data,
    status,
    statusText: 'OK',
    headers: {},
    config,
  });

  if (path === '/notifications' && method === 'get') {
    const ownIds = new Set(
      state.campers.filter((c) => c.contact_email === 'demo-parent@filoxenia.com').map((c) => c.id)
    );
    const list = isParentDemo
      ? state.notifications.filter((n) => !n.camper_id || ownIds.has(n.camper_id))
      : state.notifications;
    return ok({ notifications: list });
  }
  if (path === '/notifications/reminders' && method === 'get') {
    return ok({ reminders: computeDemoReminders(isParentDemo) });
  }
  if (path === '/notifications/reminders' && method === 'post') {
    const items = computeDemoReminders(false);
    items.forEach((item) => {
      state.notifications.unshift({
        id: ++state.nextId,
        camper_id: item.camper_id,
        title: item.title,
        message: item.message,
        sent_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      });
    });
    return ok({
      count: items.length,
      message: `Sent ${items.length} automated reminder(s) to parent portals.`,
    }, 201);
  }
  if (path === '/notifications/broadcast' && method === 'post') {
    const item = {
      id: ++state.nextId,
      title: body.title,
      message: body.message,
      sent_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };
    state.notifications.unshift(item);
    return ok(item, 201);
  }
  const notifDelMatch = path.match(/^\/notifications\/(\d+)$/);
  if (notifDelMatch && method === 'delete') {
    state.notifications = state.notifications.filter((n) => n.id !== Number(notifDelMatch[1]));
    return ok({ message: 'Deleted successfully' });
  }

  if (path === '/periods' && method === 'get') {
    return ok(state.periods);
  }
  if (path === '/periods' && method === 'post') {
    const period = {
      id: ++state.nextId,
      year: new Date(body.start_date || Date.now()).getFullYear(),
      status: 'active',
      ...body,
    };
    state.periods.unshift(period);
    return ok(period, 201);
  }
  const periodMatch = path.match(/^\/periods\/(\d+)$/);
  if (periodMatch && method === 'put') {
    const period = state.periods.find((p) => p.id === Number(periodMatch[1]));
    if (period) Object.assign(period, body);
    return ok(period || {});
  }

  if (path === '/campers' && method === 'get') {
    const q = (params.get('search') || '').toLowerCase();
    const visible = isParentDemo
      ? state.campers.filter((c) => c.contact_email === 'demo-parent@filoxenia.com')
      : state.campers;
    const list = q
      ? visible.filter(
          (c) =>
            `${c.first_name} ${c.last_name}`.toLowerCase().includes(q) ||
            (c.contact_phone || '').toLowerCase().includes(q)
        )
      : visible;
    return ok({ campers: list, total: list.length, page: 1, limit: 50 });
  }
  const camperPutMatch = path.match(/^\/campers\/(\d+)$/);
  if (camperPutMatch && method === 'put') {
    const camper = findCamper(camperPutMatch[1]);
    if (camper) Object.assign(camper, body);
    return ok(camper || {});
  }
  if (path === '/campers' && method === 'post') {
    const camper = { id: ++state.nextId, ...body };
    state.campers.unshift(camper);
    return ok(camper, 201);
  }
  if (path === '/campers/enroll' && method === 'post') {
    const camper = {
      id: ++state.nextId,
      first_name: body.first_name,
      last_name: body.last_name,
      dob: body.dob,
      gender: body.gender,
      contact_email: 'demo-parent@filoxenia.com',
    };
    const registration = {
      id: ++state.nextId,
      camper_id: camper.id,
      period_id: Number(body.period_id),
      status: 'enrolled',
      registration_code: `FX-2026-${state.nextId}`,
      submitted_at: new Date().toISOString(),
    };
    state.campers.unshift(camper);
    state.registrations.unshift(registration);
    return ok({ camper, registration }, 201);
  }

  if (path === '/groups' && method === 'get') {
    return ok(
      state.groups.map((g) => ({
        ...g,
        period: findPeriod(g.period_id),
        members: state.campers
          .filter((c) => c.group_id === g.id)
          .map((c) => ({ id: c.id, camper: c })),
      }))
    );
  }
  if (path === '/groups' && method === 'post') {
    const group = {
      id: ++state.nextId,
      period_id: Number(body.period_id),
      group_number: Number(body.group_number),
      leader_name: body.leader_name,
      assistants: body.assistants ? JSON.stringify(body.assistants) : '[]',
    };
    state.groups.push(group);
    return ok(group, 201);
  }
  const assignMatch = path.match(/^\/groups\/(\d+|unassigned)\/assign$/);
  if (assignMatch && method === 'post') {
    const targetGroup = assignMatch[1] === 'unassigned' ? null : Number(assignMatch[1]);
    const camper = findCamper(body.camper_id);
    if (camper) camper.group_id = targetGroup;
    return ok({ ok: true });
  }

  if (path === '/registrations' && method === 'get') {
    const regs = hydrateRegistrations();
    return ok(
      isParentDemo
        ? regs.filter((r) => r.camper?.contact_email === 'demo-parent@filoxenia.com')
        : regs
    );
  }
  if (path === '/registrations' && method === 'post') {
    const reg = {
      id: ++state.nextId,
      camper_id: Number(body.camper_id),
      period_id: Number(body.period_id),
      overnight_type: body.overnight_type || 'camp',
      status: 'enrolled',
      registration_code: `FX-2026-${state.nextId}`,
      submitted_at: new Date().toISOString(),
    };
    state.registrations.unshift(reg);
    return ok(reg, 201);
  }
  const regStatusMatch = path.match(/^\/registrations\/(\d+)\/status$/);
  if (regStatusMatch && method === 'put') {
    const reg = state.registrations.find((r) => r.id === Number(regStatusMatch[1]));
    if (reg) reg.status = body.status;
    return ok(reg || {});
  }
  const regParentMatch = path.match(/^\/registrations\/(\d+)\/parent$/);
  if (regParentMatch && method === 'put') {
    const reg = state.registrations.find((r) => r.id === Number(regParentMatch[1]));
    if (reg) Object.assign(reg, body);
    return ok(hydrateRegistrations().find((r) => r.id === Number(regParentMatch[1])) || {});
  }
  const regCancelMatch = path.match(/^\/registrations\/(\d+)\/cancel$/);
  if (regCancelMatch && method === 'put') {
    const reg = state.registrations.find((r) => r.id === Number(regCancelMatch[1]));
    if (reg) reg.status = 'cancelled';
    return ok({ message: 'Registration cancelled', registration: reg || {} });
  }

  if (path === '/medical' && method === 'get') {
    const list = state.medical.map((m) => ({ ...m, camper: findCamper(m.camper_id) }));
    return ok(
      isParentDemo
        ? list.filter((m) => m.camper?.contact_email === 'demo-parent@filoxenia.com')
        : list
    );
  }
  if (path === '/medical' && method === 'post') {
    const existing = state.medical.find((m) => m.camper_id === Number(body.camper_id));
    if (existing) {
      Object.assign(existing, {
        ...body,
        conditions: Array.isArray(body.conditions) ? JSON.stringify(body.conditions) : (body.conditions || '[]'),
        status: 'parent_submitted',
        submitted_at: new Date().toISOString(),
      });
      return ok(existing);
    }
    const rec = {
      id: ++state.nextId,
      ...body,
      camper_id: Number(body.camper_id),
      conditions: Array.isArray(body.conditions) ? JSON.stringify(body.conditions) : (body.conditions || '[]'),
      status: 'parent_submitted',
      submitted_at: new Date().toISOString(),
    };
    state.medical.unshift(rec);
    return ok(rec, 201);
  }
  const medReviewMatch = path.match(/^\/medical\/(\d+)\/review$/);
  if (medReviewMatch && method === 'put') {
    const rec = state.medical.find((m) => m.id === Number(medReviewMatch[1]));
    if (rec) rec.status = body.status || 'doctor_reviewed';
    return ok(rec || {});
  }

  if (path === '/payments' && method === 'get') {
    const regs = hydrateRegistrations();
    const mapped = state.payments.map((p) => ({
      ...p,
      registration: regs.find((r) => r.id === p.registration_id) || null,
    }));
    return ok(
      isParentDemo
        ? mapped.filter((p) => p.registration?.camper?.contact_email === 'demo-parent@filoxenia.com')
        : mapped
    );
  }
  if (path === '/payments' && method === 'post') {
    const payment = {
      id: ++state.nextId,
      registration_id: Number(body.registration_id),
      amount: parseFloat(body.amount),
      payment_date: body.payment_date || new Date().toISOString(),
      method: body.method || 'card',
      note: body.note || '',
      recorder: { name: 'Demo Admin' },
    };
    state.payments.unshift(payment);
    return ok(payment, 201);
  }
  const balanceMatch = path.match(/^\/payments\/camper\/(\d+)\/balance$/);
  if (balanceMatch && method === 'get') {
    const cid = Number(balanceMatch[1]);
    const regs = state.registrations.filter((r) => r.camper_id === cid && r.status === 'enrolled');
    let totalDue = 0;
    let totalPaid = 0;
    regs.forEach((r) => {
      const period = findPeriod(r.period_id);
      if (period?.price) totalDue += parseFloat(period.price);
      state.payments
        .filter((p) => p.registration_id === r.id)
        .forEach((p) => {
          totalPaid += parseFloat(p.amount);
        });
    });
    return ok({ totalDue, totalPaid, balance: totalDue - totalPaid });
  }

  if (path === '/invoices' && method === 'get') {
    const regs = hydrateRegistrations();
    return ok(
      state.invoices.map((inv) => ({
        ...inv,
        registration: regs.find((r) => r.id === inv.registration_id) || null,
      }))
    );
  }
  if (path === '/invoices' && method === 'post') {
    const inv = { id: ++state.nextId, ...body, registration_id: Number(body.registration_id) };
    state.invoices.unshift(inv);
    return ok(inv, 201);
  }
  const invMatch = path.match(/^\/invoices\/(\d+)$/);
  if (invMatch && method === 'put') {
    const inv = state.invoices.find((i) => i.id === Number(invMatch[1]));
    if (inv) Object.assign(inv, body);
    return ok(inv || {});
  }

  if (path === '/checkin' && method === 'get') {
    const regs = hydrateRegistrations();
    return ok(
      state.checkin.map((c) => ({
        ...c,
        registration: regs.find((r) => r.id === c.registration_id) || null,
      }))
    );
  }
  if (path === '/checkin/scan' && method === 'post') {
    const reg =
      state.registrations.find((r) => r.registration_code === body.registration_code) ||
      state.registrations[0];
    const log = {
      id: ++state.nextId,
      registration_id: reg ? reg.id : 1,
      event_type: body.event_type || 'arrival',
      scanned_at: new Date().toISOString(),
      scanner: { name: 'Demo Staff' },
    };
    state.checkin.unshift(log);
    return ok({ message: `Logged ${log.event_type} in demo mode!`, log }, 201);
  }

  if (path === '/food' && method === 'get') return ok(state.food);
  if (path === '/food' && method === 'post') {
    const item = { id: ++state.nextId, ...body, recorder: { id: 903, name: 'Demo Staff' } };
    state.food.unshift(item);
    return ok(item, 201);
  }

  if (path === '/incidents' && method === 'get') {
    return ok(state.incidents.map((i) => ({ ...i, camper: findCamper(i.camper_id) })));
  }
  if (path === '/incidents' && method === 'post') {
    const incident = {
      id: ++state.nextId,
      camper_id: body.camper_id ? Number(body.camper_id) : null,
      type: body.type,
      description: body.description,
      action_taken: body.action_taken || null,
      date: body.date || new Date().toISOString(),
      reporter: { id: 902, name: 'Demo Admin' },
    };
    state.incidents.unshift(incident);
    return ok({ ...incident, camper: findCamper(incident.camper_id) }, 201);
  }
  if (path === '/safety' && method === 'get') return ok(state.safety);
  if (path === '/safety' && method === 'post') {
    const check = {
      id: ++state.nextId,
      area: body.area,
      status: body.status || 'pass',
      notes: body.notes || null,
      date: body.date || new Date().toISOString(),
      inspector: { id: 902, name: 'Demo Admin' },
    };
    state.safety.unshift(check);
    return ok(check, 201);
  }

  if (path === '/staff' && method === 'get') return ok(state.staff);
  if (path === '/staff' && method === 'post') {
    const member = { id: ++state.nextId, ...body };
    state.staff.push(member);
    return ok(member, 201);
  }

  if (path === '/activities' && method === 'get') {
    const filterType = params.get('activity_type');
    const list = filterType && filterType !== 'all'
      ? state.activities.filter((a) => a.activity_type === filterType)
      : state.activities;
    return ok(list);
  }
  if (path === '/activities' && method === 'post') {
    const group = state.groups.find((g) => g.id === Number(body.group_id)) || null;
    const item = {
      id: ++state.nextId,
      title: body.title,
      activity_type: body.activity_type || 'general',
      description: body.description,
      group_id: body.group_id ? Number(body.group_id) : null,
      group,
      posted_at: new Date().toISOString(),
      author: { name: activeRole === 'admin' ? 'Nikos Nikolaidis' : 'Maria Georgiou', role: activeRole || 'staff' },
    };
    state.activities.unshift(item);
    return ok(item, 201);
  }
  if (path === '/activities/postcard' && method === 'post') {
    const camper = findCamper(body.camper_id);
    const label = camper ? `${camper.first_name} ${camper.last_name}` : 'Campers & Counselors';
    const item = {
      id: ++state.nextId,
      title: `Type Garden Postcard for ${label}`,
      activity_type: 'postcard',
      description: body.note
        ? `"${body.word || 'FILOXENIA'}" (${body.palette || 'Botanical'}) — ${body.note}`
        : `Family sent a blooming floral greeting "${body.word || 'FILOXENIA'}" in the ${body.palette || 'Dusk'} palette.`,
      posted_at: new Date().toISOString(),
      author: { name: 'Elena Papadopoulos', role: 'parent' },
    };
    state.activities.unshift(item);
    return ok(item, 201);
  }
  const actDelMatch = path.match(/^\/activities\/(\d+)$/);
  if (actDelMatch && method === 'delete') {
    state.activities = state.activities.filter((a) => a.id !== Number(actDelMatch[1]));
    return ok({ message: 'Activity removed' });
  }
  if (path === '/activities/attendance' && method === 'get') {
    return ok(
      isParentDemo
        ? state.attendance.filter((a) => a.camper?.contact_email === 'demo-parent@filoxenia.com')
        : state.attendance
    );
  }
  if (path === '/activities/attendance' && method === 'post') {
    const batch = Array.isArray(body.records)
      ? body.records
      : [{ camper_id: body.camper_id, status: body.status || 'present', notes: body.notes }];
    const group = state.groups.find((g) => g.id === Number(body.group_id)) || null;
    const created = batch.map((r) => {
      const rec = {
        id: ++state.nextId,
        group_id: body.group_id ? Number(body.group_id) : null,
        camper_id: Number(r.camper_id),
        date: body.date || new Date().toISOString(),
        session_type: body.session_type || 'morning',
        status: r.status || 'present',
        notes: r.notes || null,
        camper: findCamper(r.camper_id),
        group,
        recorder: { name: 'Maria Georgiou' },
      };
      state.attendance.unshift(rec);
      return rec;
    });
    return ok(created, 201);
  }

  return ok([]);
}
