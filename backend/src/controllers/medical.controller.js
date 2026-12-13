const prisma = require('../config/db');

const isParent = (req) => String(req.user?.role || '').toLowerCase() === 'parent';

const getMedicalRecords = async (req, res) => {
  try {
    const where = isParent(req)
      ? { camper: { contact_email: { equals: req.user?.email || '', mode: 'insensitive' } } }
      : {};

    const records = await prisma.medicalRecord.findMany({
      where,
      include: {
        camper: true,
      },
      orderBy: { submitted_at: 'desc' },
    });
    res.json(records);
  } catch (error) {
    console.error('Error fetching medical records:', error);
    res.status(500).json({ error: 'Failed to fetch medical records' });
  }
};

const createOrUpdateMedicalRecord = async (req, res) => {
  try {
    const { camper_id, allergies, conditions, medications, emergency_contact, emergency_phone } = req.body;
    const cid = Number(camper_id);

    const camper = await prisma.camper.findUnique({ where: { id: cid } });
    if (!camper) return res.status(404).json({ error: 'Camper not found' });

    if (
      isParent(req) &&
      (camper.contact_email || '').toLowerCase() !== (req.user?.email || '').toLowerCase()
    ) {
      return res.status(403).json({ error: 'Access denied for this camper medical record' });
    }

    const existingRecord = await prisma.medicalRecord.findFirst({
      where: { camper_id: cid },
    });

    let record;
    if (existingRecord) {
      record = await prisma.medicalRecord.update({
        where: { id: existingRecord.id },
        data: {
          allergies,
          conditions: conditions ? JSON.stringify(conditions) : '[]',
          medications,
          emergency_contact,
          emergency_phone,
          status: 'parent_submitted',
          submitted_at: new Date(),
        },
        include: { camper: true },
      });
    } else {
      record = await prisma.medicalRecord.create({
        data: {
          camper_id: cid,
          allergies,
          conditions: conditions ? JSON.stringify(conditions) : '[]',
          medications,
          emergency_contact,
          emergency_phone,
          status: 'parent_submitted',
          submitted_at: new Date(),
        },
        include: { camper: true },
      });
    }

    res.json(record);
  } catch (error) {
    console.error('Error saving medical record:', error);
    res.status(500).json({ error: 'Failed to save medical record' });
  }
};

const reviewMedicalRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const record = await prisma.medicalRecord.update({
      where: { id: Number(id) },
      data: { status },
      include: { camper: true },
    });

    res.json(record);
  } catch (error) {
    console.error('Error reviewing medical record:', error);
    res.status(500).json({ error: 'Failed to review medical record' });
  }
};

module.exports = {
  getMedicalRecords,
  createOrUpdateMedicalRecord,
  reviewMedicalRecord,
};
