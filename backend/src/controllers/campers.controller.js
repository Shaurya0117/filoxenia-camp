const prisma = require('../config/db');
const { v4: uuidv4 } = require('uuid');
const { detectDuplicate } = require('../services/duplicateDetector');

const isParent = (req) => String(req.user?.role || '').toLowerCase() === 'parent';

const parentEmailFilter = (req) => ({
  contact_email: {
    equals: req.user?.email || '',
    mode: 'insensitive',
  },
});

const getCampers = async (req, res) => {
  try {
    const { search, limit = 50, page = 1 } = req.query;
    const skip = (page - 1) * limit;

    const searchWhere = search
      ? {
          OR: [
            { first_name: { contains: search, mode: 'insensitive' } },
            { last_name: { contains: search, mode: 'insensitive' } },
            { contact_phone: { contains: search, mode: 'insensitive' } },
          ],
        }
      : null;

    let where = {};
    if (isParent(req) && searchWhere) {
      where = { AND: [parentEmailFilter(req), searchWhere] };
    } else if (isParent(req)) {
      where = parentEmailFilter(req);
    } else if (searchWhere) {
      where = searchWhere;
    }

    const [campers, total] = await Promise.all([
      prisma.camper.findMany({
        where,
        skip: Number(skip),
        take: Number(limit),
        orderBy: { created_at: 'desc' },
      }),
      prisma.camper.count({ where }),
    ]);

    res.json({ campers, total, page: Number(page), limit: Number(limit) });
  } catch (error) {
    console.error('Error fetching campers:', error);
    res.status(500).json({ error: 'Failed to fetch campers' });
  }
};

const getCamperById = async (req, res) => {
  try {
    const { id } = req.params;
    const camper = await prisma.camper.findUnique({
      where: { id: Number(id) },
      include: {
        registrations: { include: { period: true } },
        medical_records: true,
        group_memberships: { include: { group: true } },
      },
    });

    if (!camper) return res.status(404).json({ error: 'Camper not found' });

    if (
      isParent(req) &&
      (camper.contact_email || '').toLowerCase() !== (req.user?.email || '').toLowerCase()
    ) {
      return res.status(403).json({ error: 'Access denied for this camper profile' });
    }

    res.json(camper);
  } catch (error) {
    console.error('Error fetching camper:', error);
    res.status(500).json({ error: 'Failed to fetch camper' });
  }
};

const createCamper = async (req, res) => {
  try {
    const camperData = req.body;

    const duplicateCheck = await detectDuplicate(prisma, camperData);

    if (duplicateCheck.isDuplicate && !req.query.force) {
      return res.status(409).json({
        error: 'Potential duplicate found',
        details: duplicateCheck,
      });
    }

    const camper = await prisma.camper.create({
      data: {
        first_name: camperData.first_name,
        last_name: camperData.last_name,
        dob: new Date(camperData.dob),
        gender: camperData.gender,
        address: camperData.address,
        father_name: camperData.father_name,
        father_profession: camperData.father_profession,
        mother_name: camperData.mother_name,
        mother_profession: camperData.mother_profession,
        contact_phone: camperData.contact_phone,
        contact_email: camperData.contact_email,
        is_large_family: camperData.is_large_family || false,
      },
    });

    res.status(201).json(camper);
  } catch (error) {
    console.error('Error creating camper:', error);
    res.status(500).json({ error: 'Failed to create camper' });
  }
};

const updateCamper = async (req, res) => {
  try {
    const { id } = req.params;
    const camperData = req.body;

    const existing = await prisma.camper.findUnique({ where: { id: Number(id) } });
    if (!existing) return res.status(404).json({ error: 'Camper not found' });

    if (
      isParent(req) &&
      (existing.contact_email || '').toLowerCase() !== (req.user?.email || '').toLowerCase()
    ) {
      return res.status(403).json({ error: 'Access denied for this camper profile' });
    }

    const data = {
      first_name: camperData.first_name ?? existing.first_name,
      last_name: camperData.last_name ?? existing.last_name,
      dob: camperData.dob ? new Date(camperData.dob) : existing.dob,
      gender: camperData.gender ?? existing.gender,
      address: camperData.address ?? existing.address,
      father_name: camperData.father_name ?? existing.father_name,
      father_profession: camperData.father_profession ?? existing.father_profession,
      mother_name: camperData.mother_name ?? existing.mother_name,
      mother_profession: camperData.mother_profession ?? existing.mother_profession,
      contact_phone: camperData.contact_phone ?? existing.contact_phone,
      contact_email: isParent(req)
        ? existing.contact_email
        : (camperData.contact_email ?? existing.contact_email),
      is_large_family: isParent(req)
        ? existing.is_large_family
        : (camperData.is_large_family ?? existing.is_large_family),
    };

    const camper = await prisma.camper.update({
      where: { id: Number(id) },
      data,
    });

    res.json(camper);
  } catch (error) {
    console.error('Error updating camper:', error);
    res.status(500).json({ error: 'Failed to update camper' });
  }
};

const deleteCamper = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.camper.delete({
      where: { id: Number(id) },
    });
    res.json({ message: 'Camper deleted successfully' });
  } catch (error) {
    console.error('Error deleting camper:', error);
    res.status(500).json({ error: 'Failed to delete camper' });
  }
};

const enrollCamper = async (req, res) => {
  try {
    const { first_name, last_name, dob, gender, period_id, contact_phone, overnight_type } = req.body;

    if (!first_name || !last_name || !dob || !period_id) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = await prisma.$transaction(async (tx) => {
      const camper = await tx.camper.create({
        data: {
          first_name,
          last_name,
          dob: new Date(dob),
          gender,
          contact_phone: contact_phone || null,
          contact_email: req.user ? req.user.email : null,
        },
      });

      const registration = await tx.registration.create({
        data: {
          camper_id: camper.id,
          period_id: parseInt(period_id, 10),
          overnight_type: overnight_type || 'camp',
          status: 'enrolled',
          registration_code: uuidv4(),
        },
        include: { period: true },
      });

      return { camper, registration };
    });

    res.status(201).json(result);
  } catch (error) {
    console.error('Error enrolling camper:', error);
    res.status(500).json({ error: 'Failed to enroll camper' });
  }
};

module.exports = {
  getCampers,
  getCamperById,
  createCamper,
  updateCamper,
  deleteCamper,
  enrollCamper,
};
