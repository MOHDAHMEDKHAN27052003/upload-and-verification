import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './user.schema.js';
import ImageKit from '@imagekit/nodejs';

@Injectable()
export class UserService {
  private imagekit: ImageKit;

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {
    // Initialize ImageKit client (privateKey only used server-side)
    this.imagekit = new ImageKit({
      privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
    });
  }

  async getCurrentUser(userId: string) {
    const user = await this.userModel.findById(userId).exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return { user };
  }

  // Generate ImageKit upload authentication parameters
  getImageKitAuthParams() {
    const authParams = this.imagekit.helper.getAuthenticationParameters();
    return {
      ...authParams,
      publicKey: process.env.IMAGEKIT_PUBLIC_KEY, // Frontend upload also needs publicKey
    };
  }

  async saveProfileImage(userId: string, fileId: string, url: string) {
    const user = await this.userModel.findById(userId).exec();
    if (!user) throw new NotFoundException('User not found');

    // Delete previous image from ImageKit if it exists and is different
    if (user.profileImage?.fileId && user.profileImage.fileId !== fileId) {
      try {
        await this.imagekit.files.delete(user.profileImage.fileId);
      } catch (err) {
        // log but don't block saving new image
        console.warn('Failed to delete old ImageKit file:', err);
      }
    }

    user.profileImage = { fileId, url };
    await user.save();

    return { message: 'Profile image saved', profileImage: user.profileImage };
  }
}