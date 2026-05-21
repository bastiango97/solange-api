const { PrismaClient } = require('../generated/prisma');

const prisma = new PrismaClient();

exports.generatePhotoUrl = async (req, res) => {
  const { photoId } = req.body;

  if (!photoId) {
    return res.status(400).json({ error: 'Missing photoId in body' });
  }

  try {
    // Buscar el registro de hotel_photos
    const photo = await prisma.hotel_photos.findUnique({
      where: { photo_id: photoId }
    });

    if (!photo) {
      return res.status(404).json({ error: 'Hotel photo not found' });
    }

    // Buscar el archivo en directus_files
    const file = await prisma.directus_files.findUnique({
      where: { id: photo.photo_file }
    });

    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Construir el URL
    const bucket = 'solange';
    const region = 'us-central-1';
    const url = `https://s3.${region}.wasabisys.com/${bucket}/${file.filename_disk}`;

    // Actualizar el campo photo_url en hotel_photos
    await prisma.hotel_photos.update({
      where: { photo_id: photoId },
      data: { photo_url: url }
    });

    return res.json({ success: true, photo_url: url });

  } catch (error) {
    console.error('Error generating photo URL:', error);
    return res.status(500).json({ error: 'Server error' });
  }
};
