import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateReviewDto {
    @ApiPropertyOptional({ example: 'Máy chạy mượt, pin trâu', description: 'Nội dung bình luận (tối đa 1000 ký tự)' })
    @IsOptional()
    @Transform(trim)
    @IsString()
    @IsNotEmpty({ message: 'Bình luận không được để trống' })
    @MaxLength(1000)
    comment?: string;

    @ApiPropertyOptional({ example: 5, description: 'Số sao 1-5 (cần đăng nhập)' })
    @IsOptional()
    @IsInt({ message: 'Số sao phải là số nguyên' })
    @Min(1, { message: 'Số sao từ 1 đến 5' })
    @Max(5, { message: 'Số sao từ 1 đến 5' })
    rating?: number;

    @ApiPropertyOptional({ example: 'Nguyễn Văn A', description: 'Tên hiển thị của khách (bắt buộc khi chưa đăng nhập; user đăng nhập thì bỏ qua)' })
    @IsOptional()
    @Transform(trim)
    @IsString()
    @IsNotEmpty({ message: 'Tên không được để trống' })
    @MaxLength(50)
    guest_name?: string;
}