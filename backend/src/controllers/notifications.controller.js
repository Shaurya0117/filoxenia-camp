const prisma = require('../config/db');

const isParent = (req) => String(req.user?.role || '').toLowerCase() === 'parent';

const getNotifications = async (req, res) => {
  try {
    const { camper_id } = req.query;

    let where = { camper_id: null };
    if (isParent(req)) {
      const ownCampers = await prisma.camper.findMany({
        where: { contact_email: { equals: req.user?.email || '', mode: 'insensitive' } },
        select: { id: true },
      });
      const ownIds = ownCampers.map((c) => c.id);
      if (camper_id && ownIds.includes(Number(camper_id))) {
        where = { OR: [{ camper_id: Number(camper_id) }, { camper_id: null }] };
      } else if (ownIds.length > 0) {
        where = { OR: [{ camper_id: { in: ownIds } }, { camper_id: null }] };
      }
    } else if (camper_id) {
      where = { OR: [{ camper_id: Number(camper_id) }, { camper_id: null }] };
    }

    const notifications = await prisma.notification.findMany({
      where,
      orderBy: { sent_at: 'desc' },
      take: 25,
    });

    res.json({ notifications });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
};

const buildReminderItems = (campers) => {
  const reminders = [];
  campers.forEach((camper) => {
    const fullName = `${camper.first_name} ${camper.last_name}`.trim();
    const latestMedical = camper.medical_records?.[0] || null;

    if (!latestMedical) {
      reminders.push({
        id: `med-missing-${camper.id}`,
        camper_id: camper.id,
        camperName: fullName,
        category: 'medical',
        severity: 'warning',
        title: 'Medical clearance needed',
        message: `${fullName} does not have a medical & allergy form on file yet.`,
      });
    } else if (latestMedical.status !== 'doctor_reviewed') {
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

    const activeRegs = (camper.registrations || []).filter((r) => r.status === 'enrolled');
    let totalDue = 0;
    let totalPaid = 0;
    activeRegs.forEach((r) => {
      totalDue += parseFloat(r.period?.price || 0);
      (r.payments || []).forEach((p) => {
        totalPaid += parseFloat(p.amount || 0);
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
};

const getActionReminders = async (req, res) => {
  try {
    const where = isParent(req)
      ? { contact_email: { equals: req.user?.email || '', mode: 'insensitive' } }
      : {};

    const campers = await prisma.camper.findMany({
      where,
      include: {
        medical_records: { orderBy: { submitted_at: 'desc' }, take: 1 },
        registrations: {
          include: {
            period: true,
            payments: true,
          },
        },
      },
    });

    const reminders = buildReminderItems(campers);
    res.json({ reminders });
  } catch (error) {
    console.error('Error building reminders:', error);
    res.status(500).json({ error: 'Failed to compute reminders' });
  }
};

const dispatchReminders = async (req, res) => {
  try {
    const { category } = req.body || {};
    const campers = await prisma.camper.findMany({
      include: {
        medical_records: { orderBy: { submitted_at: 'desc' }, take: 1 },
        registrations: { include: { period: true, payments: true } },
      },
    });

    let items = buildReminderItems(campers);
    if (category && category !== 'all') {
      items = items.filter((r) => r.category === category);
    }

    const created = [];
    for (const item of items) {
      const note = await prisma.notification.create({
        data: {
          camper_id: item.camper_id,
          title: item.title,
          message: item.message,
          type: item.category === 'payment' ? 'alert' : 'reminder',
          channel: 'reminder',
        },
      });
      created.push(note);
    }

    res.status(201).json({
      count: created.length,
      message: created.length
        ? `Sent ${created.length} automated reminder(s) to parent portals.`
        : 'All families are currently up to date.',
      notifications: created,
    });
  } catch (error) {
    console.error('Error dispatching reminders:', error);
    res.status(500).json({ error: 'Failed to dispatch reminders' });
  }
};

const createBroadcast = async (req, res) => {
  try {
    const { title, message, type } = req.body;

    if (!title || !message) {
      return res.status(400).json({ error: 'Title and message are required' });
    }

    const broadcast = await prisma.notification.create({
      data: {
        title,
        message,
        type: type || 'broadcast',
        channel: 'dashboard',
        camper_id: null,
      },
    });

    res.status(201).json(broadcast);
  } catch (error) {
    console.error('Error creating broadcast:', error);
    res.status(500).json({ error: 'Failed to create broadcast' });
  }
};

const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.notification.delete({
      where: { id: Number(id) },
    });
    res.json({ message: 'Deleted successfully' });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ error: 'Failed to delete notification' });
  }
};

module.exports = {
  getNotifications,
  getActionReminders,
  dispatchReminders,
  createBroadcast,
  deleteNotification,
};
