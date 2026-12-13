const prisma = require('../config/db');

const isParent = (req) => String(req.user?.role || '').toLowerCase() === 'parent';

const getActivities = async (req, res) => {
  try {
    const { activity_type } = req.query;
    const where = activity_type && activity_type !== 'all' ? { activity_type } : {};

    const posts = await prisma.activityPost.findMany({
      where,
      include: {
        group: true,
        period: true,
        author: { select: { name: true, role: true } },
      },
      orderBy: { posted_at: 'desc' },
      take: 40,
    });

    res.json(posts);
  } catch (error) {
    console.error('Error fetching activity posts:', error);
    res.status(500).json({ error: 'Failed to fetch activity feed' });
  }
};

const createActivity = async (req, res) => {
  try {
    const { title, activity_type, description, group_id, period_id } = req.body;
    if (!title || !description) {
      return res.status(400).json({ error: 'Title and description are required' });
    }

    const post = await prisma.activityPost.create({
      data: {
        title,
        activity_type: activity_type || 'general',
        description,
        group_id: group_id ? Number(group_id) : null,
        period_id: period_id ? Number(period_id) : null,
        author_id: req.user?.id || null,
      },
      include: {
        group: true,
        period: true,
        author: { select: { name: true, role: true } },
      },
    });

    res.status(201).json(post);
  } catch (error) {
    console.error('Error creating activity post:', error);
    res.status(500).json({ error: 'Failed to create activity post' });
  }
};

const createParentPostcard = async (req, res) => {
  try {
    const { word, palette, camper_id, note } = req.body;
    if (!word && !note) {
      return res.status(400).json({ error: 'Postcard message or word is required' });
    }

    let camperLabel = 'Campers & Counselors';
    let groupId = null;
    if (camper_id) {
      const camper = await prisma.camper.findUnique({
        where: { id: Number(camper_id) },
        include: { group_memberships: true },
      });
      if (camper) {
        if (
          isParent(req) &&
          (camper.contact_email || '').toLowerCase() !== (req.user?.email || '').toLowerCase()
        ) {
          return res.status(403).json({ error: 'Cannot send postcard for another family' });
        }
        camperLabel = `${camper.first_name} ${camper.last_name}`.trim();
        groupId = camper.group_memberships?.[0]?.group_id || null;
      }
    }

    const post = await prisma.activityPost.create({
      data: {
        title: `Type Garden Postcard for ${camperLabel}`,
        activity_type: 'postcard',
        description: note
          ? `"${word || 'FILOXENIA'}" (${palette || 'Botanical'}) — ${note}`
          : `Family sent a blooming floral greeting "${word || 'FILOXENIA'}" in the ${palette || 'Dusk'} palette.`,
        group_id: groupId,
        author_id: req.user?.id || null,
      },
      include: {
        group: true,
        author: { select: { name: true, role: true } },
      },
    });

    res.status(201).json(post);
  } catch (error) {
    console.error('Error sending postcard:', error);
    res.status(500).json({ error: 'Failed to send postcard' });
  }
};

const deleteActivity = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.activityPost.delete({ where: { id: Number(id) } });
    res.json({ message: 'Activity removed' });
  } catch (error) {
    console.error('Error deleting activity:', error);
    res.status(500).json({ error: 'Failed to delete activity' });
  }
};

const getAttendance = async (req, res) => {
  try {
    const { group_id } = req.query;
    const where = {};

    if (isParent(req)) {
      where.camper = {
        contact_email: { equals: req.user?.email || '', mode: 'insensitive' },
      };
    } else if (group_id) {
      where.group_id = Number(group_id);
    }

    const records = await prisma.attendanceRecord.findMany({
      where,
      include: {
        camper: true,
        group: true,
        recorder: { select: { name: true } },
      },
      orderBy: { date: 'desc' },
      take: 60,
    });

    res.json(records);
  } catch (error) {
    console.error('Error fetching attendance:', error);
    res.status(500).json({ error: 'Failed to fetch attendance records' });
  }
};

const recordAttendance = async (req, res) => {
  try {
    const { group_id, date, session_type, records, camper_id, status, notes } = req.body;
    const recorded_by = req.user?.id || null;
    const parsedDate = date ? new Date(date) : new Date();

    const batch = Array.isArray(records) && records.length > 0
      ? records
      : camper_id
        ? [{ camper_id, status: status || 'present', notes }]
        : [];

    if (batch.length === 0) {
      return res.status(400).json({ error: 'No attendance entries provided' });
    }

    const created = await prisma.$transaction(
      batch.map((entry) =>
        prisma.attendanceRecord.create({
          data: {
            group_id: group_id ? Number(group_id) : null,
            camper_id: Number(entry.camper_id),
            date: parsedDate,
            session_type: session_type || 'morning',
            status: entry.status || 'present',
            notes: entry.notes || null,
            recorded_by,
          },
          include: { camper: true, group: true, recorder: { select: { name: true } } },
        })
      )
    );

    res.status(201).json(created);
  } catch (error) {
    console.error('Error recording attendance:', error);
    res.status(500).json({ error: 'Failed to record attendance' });
  }
};

module.exports = {
  getActivities,
  createActivity,
  createParentPostcard,
  deleteActivity,
  getAttendance,
  recordAttendance,
};
