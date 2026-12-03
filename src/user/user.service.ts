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
    if (!file) throw new BadRequestException('Please provide an avatar file');

    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Only JPG, PNG, or WebP formats are supported');
    }

    // Fetch current user (need the existing avatarFileId)
    const user = await this.userModel
      .findById(userId)
      .select('+avatarFileId')   // since it's select:false
      .exec();
    if (!user) throw new NotFoundException('User not found');

    const oldFileId = user.avatarFileId;

    try {
      const uploadResponse = await this.imageKit.files.upload({
        file: await toFile(file.buffer, `avatar_${userId}_${Date.now()}`),
        fileName: `avatar_${userId}_${Date.now()}`,
        folder: '/upload-and-verification/avatars',
      });

      const updatedUser = await this.userModel.findByIdAndUpdate(
        userId,
        {
          avatarUrl: uploadResponse.url,
          avatarFileId: uploadResponse.fileId,   // save new fileId
        },
        { returnDocument: 'after' },
      ).exec();

      if (!updatedUser) throw new NotFoundException('User not found');

      // Delete the old avatar AFTER the DB update succeeds.
      // (Doing it after ensures we don't lose the old file if the DB update fails.)
      if (oldFileId) {
        try {
          await this.imageKit.files.delete(oldFileId);
        } catch (delErr) {
          // Don't fail the request just because cleanup failed;
          // log it so you can sweep orphans later.
          console.error(`Failed to delete old avatar ${oldFileId}:`, delErr);
        }
      }

      return { avatarUrl: updatedUser.avatarUrl };
    } catch (error: any) {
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