// user.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './user.schema.js';
import ImageKit, { toFile } from '@imagekit/nodejs';

@Injectable()
export class UserService {
  private imageKit: ImageKit;

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {
    this.imageKit = new ImageKit({
      privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
    });
  }

  async uploadAvatar(userId: string, file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Please provide an avatar file');
    }

    // Optional: Validate file type
    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Only JPG, PNG, or WebP formats are supported');
    }

    try {
      // Upload using buffer (recommended, no need to save to local disk temporarily)
      const uploadResponse = await this.imageKit.files.upload({
        file: await toFile(file.buffer, `avatar_${userId}_${Date.now()}`),
        fileName: `avatar_${userId}_${Date.now()}`,
        folder: '/avatars', // Optional: store in a specific folder
      });

      // Update user's avatar URL in database
      const updatedUser = await this.userModel.findByIdAndUpdate(
        userId,
        { avatarUrl: uploadResponse.url },
        { returnDocument: 'after' },
      ).exec();

      if (!updatedUser) {
        throw new NotFoundException('User not found');
      }

      return { avatarUrl: updatedUser.avatarUrl };
    } catch (error: any) {
      // Handle ImageKit upload errors
      throw new BadRequestException(`Avatar upload failed: ${error.message}`);
    }
  }

  // Keep your original method
  async getCurrentUser(userId: string) {
    const user = await this.userModel.findById(userId).exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return { user };
  }
}