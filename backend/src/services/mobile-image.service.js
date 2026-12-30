const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { prisma } = require('../config/database');
const AppError = require('../middleware/error.middleware').AppError;
const { HTTP_STATUS, ERROR_CODES } = require('../utils/constants');
const socketService = require('./socket.service');

const addImage = async (mobileId, { imageUrl, isPrimary = false, sortOrder = 0 }) => {
  const mobile = await prisma.mobile.findUnique({ where: { id: mobileId } });
  if (!mobile) {
    throw new AppError('Mobile model not found', HTTP_STATUS.NOT_FOUND, ERROR_CODES.MOBILE_NOT_FOUND);
  }

  if (typeof imageUrl === 'string' && imageUrl.startsWith('data:image/')) {
    throw new AppError('Local disk image storage is not supported. Images must be uploaded directly to Cloudinary.', HTTP_STATUS.BAD_REQUEST, ERROR_CODES.VALIDATION_ERROR);
  }

  const finalImageUrl = imageUrl;

  const existingImagesCount = await prisma.mobileImage.count({ where: { mobileId } });

  const shouldBePrimary = existingImagesCount === 0 ? true : Boolean(isPrimary);

  let newImage;
  if (shouldBePrimary) {
    newImage = await prisma.$transaction(async (tx) => {
      await tx.mobileImage.updateMany({
        where: { mobileId },
        data: { isPrimary: false },
      });
      return tx.mobileImage.create({
        data: {
          mobileId,
          imageUrl: finalImageUrl,
          isPrimary: true,
          sortOrder: Number(sortOrder) || 0,
        },
      });
    });
  } else {
    newImage = await prisma.mobileImage.create({
      data: {
        mobileId,
        imageUrl: finalImageUrl,
        isPrimary: false,
        sortOrder: Number(sortOrder) || 0,
      },
    });
  }

  socketService.broadcastEvent('mobile:updated', {
    mobileId,
    timestamp: new Date().toISOString(),
  });

  return newImage;
};

const setPrimaryImage = async (mobileId, imageId) => {
  const image = await prisma.mobileImage.findUnique({ where: { id: imageId } });

  if (!image || image.mobileId !== mobileId) {
    throw new AppError('Image not found for this mobile', HTTP_STATUS.NOT_FOUND, ERROR_CODES.IMAGE_NOT_FOUND);
  }

  const updatedImage = await prisma.$transaction(async (tx) => {
    await tx.mobileImage.updateMany({
      where: { mobileId },
      data: { isPrimary: false },
    });

    return tx.mobileImage.update({
      where: { id: imageId },
      data: { isPrimary: true },
    });
  });

  socketService.broadcastEvent('mobile:updated', {
    mobileId,
    timestamp: new Date().toISOString(),
  });

  return updatedImage;
};

const { deleteFromCloudinary } = require('./cloudinary.service');

const replaceImage = async (mobileId, imageId, newImageUrl) => {
  const image = await prisma.mobileImage.findUnique({ where: { id: imageId } });

  if (!image || image.mobileId !== mobileId) {
    throw new AppError('Image not found for this mobile', HTTP_STATUS.NOT_FOUND, ERROR_CODES.IMAGE_NOT_FOUND);
  }

  const oldUrl = image.imageUrl;

  const updatedImage = await prisma.mobileImage.update({
    where: { id: imageId },
    data: { imageUrl: newImageUrl },
  });

  if (oldUrl && oldUrl !== newImageUrl) {
    if (oldUrl.includes('cloudinary.com')) {
      await deleteFromCloudinary(oldUrl).catch((err) => console.error('⚠️ [IMAGE CLEANUP ERROR]:', err?.message || err));
    } else if (oldUrl.startsWith('/uploads/mobiles/')) {
      try {
        const localPath = path.join(process.cwd(), oldUrl);
        if (fs.existsSync(localPath)) fs.unlinkSync(localPath);
      } catch (e) {}
    }
  }

  socketService.broadcastEvent('mobile:updated', {
    mobileId,
    timestamp: new Date().toISOString(),
  });

  return updatedImage;
};

const deleteImage = async (mobileId, imageId) => {
  const image = await prisma.mobileImage.findUnique({ where: { id: imageId } });

  if (!image || image.mobileId !== mobileId) {
    throw new AppError('Image not found for this mobile', HTTP_STATUS.NOT_FOUND, ERROR_CODES.IMAGE_NOT_FOUND);
  }

  const wasPrimary = image.isPrimary;

  await prisma.$transaction(async (tx) => {
    await tx.mobileImage.delete({ where: { id: imageId } });

    if (wasPrimary) {
      const remainingImage = await tx.mobileImage.findFirst({
        where: { mobileId },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      });

      if (remainingImage) {
        await tx.mobileImage.update({
          where: { id: remainingImage.id },
          data: { isPrimary: true },
        });
      }
    }
  });

  if (image.imageUrl) {
    if (image.imageUrl.includes('cloudinary.com')) {
      await deleteFromCloudinary(image.imageUrl).catch((err) => console.error('⚠️ [IMAGE CLEANUP ERROR]:', err?.message || err));
    } else if (image.imageUrl.startsWith('/uploads/mobiles/')) {
      try {
        const localPath = path.join(process.cwd(), image.imageUrl);
        if (fs.existsSync(localPath)) {
          fs.unlinkSync(localPath);
        }
      } catch (e) {
      }
    }
  }

  socketService.broadcastEvent('mobile:updated', {
    mobileId,
    timestamp: new Date().toISOString(),
  });

  return { message: 'Image deleted successfully' };
};

const getMobileImages = async (mobileId) => {
  const images = await prisma.mobileImage.findMany({
    where: { mobileId },
    orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
  });

  return images;
};

module.exports = {
  addImage,
  replaceImage,
  setPrimaryImage,
  deleteImage,
  getMobileImages,
};
