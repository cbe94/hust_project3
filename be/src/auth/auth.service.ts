import {
    Injectable,
    ConflictException,
    UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
    constructor(
        private usersService: UsersService,
        private jwtService: JwtService,
    ) { }

    async register(registerDto: RegisterDto) {
        const { email, username, password, fullName } = registerDto;

        // Check if user already exists
        const existingUserByEmail = await this.usersService.findByEmail(email);
        if (existingUserByEmail) {
            throw new ConflictException('Email already exists');
        }

        const existingUserByUsername =
            await this.usersService.findByUsername(username);
        if (existingUserByUsername) {
            throw new ConflictException('Username already exists');
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        const user = await this.usersService.create({
            email,
            username,
            password: hashedPassword,
            fullName,
        });

        // Generate token
        const token = this.generateToken(user.id);

        return {
            user: this.sanitizeUser(user),
            token,
        };
    }

    async login(loginDto: LoginDto) {
        const { emailOrUsername, password } = loginDto;

        // Find user by email or username
        let user = await this.usersService.findByEmail(emailOrUsername);
        if (!user) {
            user = await this.usersService.findByUsername(emailOrUsername);
        }

        if (!user) {
            throw new UnauthorizedException('Invalid credentials');
        }

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            throw new UnauthorizedException('Invalid credentials');
        }

        // Generate token
        const token = this.generateToken(user.id);

        return {
            user: this.sanitizeUser(user),
            token,
        };
    }

    private generateToken(userId: string): string {
        const payload = { sub: userId };
        return this.jwtService.sign(payload);
    }

    private sanitizeUser(user: any) {
        const { password, ...result } = user;
        return result;
    }
}
