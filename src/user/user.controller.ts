// user.controller.ts
import { Controller, Get, Post, UseGuards, Req, UnauthorizedException, UseInterceptors, UploadedFile, BadRequestException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import { UserService } from './user.service.js';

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

  @Post('avatar')
  @UseGuards(AuthGuard('jwt'))
  @UseInterceptors(FileInterceptor('file')) // 'file' must match the form field name
  async uploadAvatar(
    @Req() req: RequestWithUser,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!req.user) throw new UnauthorizedException('No user found in request');
    if (!file) throw new BadRequestException('Please select a file to upload');
    
    return this.userService.uploadAvatar(req.user.userId, file);
  }
}