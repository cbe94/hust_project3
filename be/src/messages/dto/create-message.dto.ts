import { IsString, IsNotEmpty, IsUUID } from 'class-validator';

export class CreateMessageDto {
    @IsUUID()
    @IsNotEmpty()
    receiverId: string;

    @IsString()
    @IsNotEmpty()
    content: string;
}

