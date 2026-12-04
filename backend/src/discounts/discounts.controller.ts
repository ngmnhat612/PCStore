import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { DiscountsService } from './discounts.service';
import { ValidateCouponDto } from './dto/validate-coupon.dto';

@ApiTags('discounts')
@Controller('discounts')
export class DiscountsController {
    constructor(private readonly discountsService: DiscountsService) { }

    @Post('validate')
    @HttpCode(200)
    @ApiOperation({ summary: 'Kiểm tra mã giảm giá (xem trước, chưa trừ lượt). Gửi subtotal để biết số tiền giảm' })
    validate(@Body() dto: ValidateCouponDto) {
        return this.discountsService.validate(dto.code, dto.subtotal);
    }
}