// user.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';
import { UserService } from './user.service.js';
import { SaveImageDto } from './save-image.dto.js';

interface RequestWithUser extends Request {
  user: { userId: string };
}

@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('me')
  @UseGuards(AuthGuard('jwt'))
  async getCurrentUser(@Req() req: RequestWithUser) {
    if (!req.user) throw new UnauthorizedException('No user found in request');
    return this.userService.getCurrentUser(req.user.userId);
  }

  @Get('imagekit-auth')
  @UseGuards(AuthGuard('jwt'))
  getImageKitAuth() {
    return this.userService.getImageKitAuthParams();
  }

  // New endpoint: save fileId + url for the authenticated user
  @Post('profile-image')
  @UseGuards(AuthGuard('jwt'))
  async saveProfileImage(
    @Req() req: RequestWithUser,
    @Body() dto: SaveImageDto,
  ) {
    if (!req.user) throw new UnauthorizedException('No user found in request');
    return this.userService.saveProfileImage(
      req.user.userId,
      dto.fileId,
      dto.url,
    );
  }
}