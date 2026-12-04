
import { Body, Controller, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OptionalJwtGuard } from '../auth/guards/optional-jwt-auth.guard';
import { CheckoutService } from './checkout.service';
import { CheckoutPreviewDto } from './dto/checkout-preview.dto';
import { ownerFromRequest } from './owner.util';

@ApiTags('checkout')
@ApiBearerAuth()
@ApiHeader({
    name: 'X-Session-Id',
    required: false,
    description: 'UUID giỏ khách (chỉ cần khi không gửi items)',
})
@UseGuards(OptionalJwtGuard)
@Controller('checkout')
export class CheckoutController {
    constructor(private readonly checkoutService: CheckoutService) { }

    @Post('preview')
    @HttpCode(200)
    @ApiOperation({
        summary: 'Xem trước đơn: giá từ DB, kiểm tồn kho, mã giảm, điểm, VAT, phí ship (không trừ gì)',
    })
    preview(@Req() req: any, @Body() dto: CheckoutPreviewDto) {
        return this.checkoutService.preview(ownerFromRequest(req), dto);
    }
}
