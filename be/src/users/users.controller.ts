import { Controller, Get, Param, Put, Body, UseGuards, NotFoundException, ForbiddenException, Request } from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) { }

    @UseGuards(JwtAuthGuard)
    @Get(':id')
    async findOne(@Param('id') id: string) {
        const user = await this.usersService.findOne(id);
        if (!user) {
            throw new NotFoundException('User not found');
        }
        // Don't return password
        const { password, ...userWithoutPassword } = user;
        return userWithoutPassword;
    }

    @UseGuards(JwtAuthGuard)
    @Put(':id')
    async update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto, @Request() req) {
        // Only allow users to update their own profile
        if (id !== req.user.id) {
            throw new ForbiddenException('You can only update your own profile');
        }
        const user = await this.usersService.update(id, updateUserDto);
        if (!user) {
            throw new NotFoundException('User not found');
        }
        // Don't return password
        const { password, ...userWithoutPassword } = user;
        return userWithoutPassword;
    }
}

