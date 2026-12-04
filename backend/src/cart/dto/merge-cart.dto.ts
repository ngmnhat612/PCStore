import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';

export class MergeCartDto {
    @ApiProperty({ example: '3f2b8c1e-6d4a-4a7b-9c1d-2e5f7a8b9c0d', description: 'session_id (UUID) của giỏ khách' })
    @Matches(/^[A-Za-z0-9-]{8,64}$/, { message: 'session_id không hợp lệ' })
    session_id: string;
}