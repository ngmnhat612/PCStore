import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, Matches } from 'class-validator';

export enum StatsRange {
    D7 = '7d',
    D30 = '30d',
    M12 = '12m',
}

export class QueryAdminStatsDto {
    @ApiPropertyOptional({ enum: StatsRange, default: StatsRange.D7, description: '7d, 30d: theo ngày; 12m: theo tháng' })
    @IsOptional()
    @IsEnum(StatsRange, { message: 'range chỉ nhận 7d, 30d hoặc 12m' })
    range?: StatsRange;
}

// Giá trị trùng tên đơn vị của $dateTrunc trong MongoDB
export enum Granularity {
    DAY = 'day',
    WEEK = 'week',
    MONTH = 'month',
    QUARTER = 'quarter',
    YEAR = 'year',
}

export enum CompareMode {
    PREVIOUS = 'previous',
    YEAR_AGO = 'year_ago',
}

export class QueryRevenueStatsDto {
    @ApiProperty({ enum: Granularity, example: 'month', description: 'Gộp theo ngày/tuần (bắt đầu thứ Hai)/tháng/quý/năm' })
    @IsEnum(Granularity, { message: 'granularity chỉ nhận day, week, month, quarter hoặc year' })
    granularity: Granularity;

    @ApiProperty({ example: '2026-11-01', description: 'Ngày bắt đầu (giờ VN), YYYY-MM-DD' })
    @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'from phải có dạng YYYY-MM-DD' })
    from: string;

    @ApiProperty({ example: '2026-12-03', description: 'Ngày kết thúc (gồm cả ngày này), YYYY-MM-DD' })
    @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'to phải có dạng YYYY-MM-DD' })
    to: string;

    @ApiPropertyOptional({ enum: CompareMode, description: 'previous = khoảng liền trước (dài bằng nhau); year_ago = cùng ngày năm trước. Bỏ trống = không so sánh' })
    @IsOptional()
    @IsEnum(CompareMode, { message: 'compare chỉ nhận previous hoặc year_ago' })
    compare?: CompareMode;
}