const prisma = require('../config/db');
const { v4: uuidv4 } = require('uuid');

const isParent = (req) => String(req.user?.role || '').toLowerCase() === 'parent';

const getRegistrations = async (req, res) => {
  try {
    const where = isParent(req)
      ? { camper: { contact_email: { equals: req.user?.email || '', mode: 'insensitive' } } }
      : {};

    const registrations = await prisma.registration.findMany({
      where,
      include: {
        camper: true,
        period: true,
        payments: true,
      },
      orderBy: { submitted_at: 'desc' },
    });
    res.json(registrations);
  } catch (error) {
    console.error('Error fetching registrations:', error);
    res.status(500).json({ error: 'Failed to fetch registrations' });
  }
};

const createRegistration = async (req, res) => {
  try {
    const { camper_id, period_id, overnight_type } = req.body;

    const period = await prisma.period.findUnique({
      where: { id: Number(period_id) },
      include: { _count: { select: { registrations: true } } },
    });

    if (!period) return res.status(404).json({ error: 'Period not found' });

    let status = 'enrolled';
    if (period._count.registrations >= period.capacity) {
      status = 'waitlisted';
    }

    const camper = await prisma.camper.findUnique({ where: { id: Number(camper_id) } });
    if (!camper) return res.status(404).json({ error: 'Camper not found' });

    let has_mismatch_flag = false;
    if (
      period.gender &&
      period.gender.toLowerCase() !== 'all' &&
      period.gender.toLowerCase() !== 'co-ed' &&
      camper.gender &&
      camper.gender.toLowerCase() !== period.gender.toLowerCase()
    ) {
      has_mismatch_flag = true;
    }

    const registration = await prisma.registration.create({
      data: {
        camper_id: Number(camper_id),
        period_id: Number(period_id),
        overnight_type,
        status,
        has_mismatch_flag,
        registration_code: uuidv4(),
      },
      include: { camper: true, period: true },
    });

    res.status(201).json(registration);
  } catch (error) {
    console.error('Error creating registration:', error);
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'Camper is already registered for this period' });
    }
    res.status(500).json({ error: 'Failed to create registration' });
  }
};

const updateRegistrationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const registration = await prisma.registration.update({
      where: { id: Number(id) },
      data: { status },
      include: { camper: true, period: true },
    });
    res.json(registration);
  } catch (error) {
    console.error('Error updating registration:', error);
    res.status(500).json({ error: 'Failed to update registration' });
  }
};

const updateMyRegistration = async (req, res) => {
  try {
    const { id } = req.params;
    const { overnight_type, period_id } = req.body;

    const existing = await prisma.registration.findUnique({
      where: { id: Number(id) },
      include: { camper: true, period: true },
    });
    if (!existing) return res.status(404).json({ error: 'Registration not found' });

    if (
      isParent(req) &&
      (existing.camper?.contact_email || '').toLowerCase() !== (req.user?.email || '').toLowerCase()
    ) {
      return res.status(403).json({ error: 'Access denied for this registration' });
    }

    const data = {};
    if (overnight_type !== undefined) data.overnight_type = overnight_type;
    if (period_id !== undefined && Number(period_id) !== existing.period_id) {
      const targetPeriod = await prisma.period.findUnique({ where: { id: Number(period_id) } });
      if (!targetPeriod) return res.status(404).json({ error: 'Selected period not found' });
      data.period_id = Number(period_id);
    }

    const updated = await prisma.registration.update({
      where: { id: Number(id) },
      data,
      include: { camper: true, period: true },
    });

    res.json(updated);
  } catch (error) {
    console.error('Error updating parent registration:', error);
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'Camper is already registered for that session' });
    }
    res.status(500).json({ error: 'Failed to update registration' });
  }
};

const cancelMyRegistration = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prisma.registration.findUnique({
      where: { id: Number(id) },
      include: { camper: true },
    });
    if (!existing) return res.status(404).json({ error: 'Registration not found' });

    if (
      isParent(req) &&
      (existing.camper?.contact_email || '').toLowerCase() !== (req.user?.email || '').toLowerCase()
    ) {
      return res.status(403).json({ error: 'Access denied for this registration' });
    }

    const updated = await prisma.registration.update({
      where: { id: Number(id) },
      data: { status: 'cancelled' },
      include: { camper: true, period: true },
    });

    res.json({ message: 'Registration cancelled', registration: updated });
  } catch (error) {
    console.error('Error cancelling registration:', error);
    res.status(500).json({ error: 'Failed to cancel registration' });
  }
};

module.exports = {
  getRegistrations,
  createRegistration,
  updateRegistrationStatus,
  updateMyRegistration,
  cancelMyRegistration,
};
