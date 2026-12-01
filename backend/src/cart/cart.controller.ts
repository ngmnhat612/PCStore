import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OptionalJwtGuard } from '../auth/guards/optional-jwt-auth.guard';
import { CartOwner } from './cart-owner.decorator';
import type { CartOwnerInfo } from './cart-owner.decorator';
import { CartService } from './cart.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { MergeCartDto } from './dto/merge-cart.dto';

@ApiTags('cart')
@ApiBearerAuth()
@ApiHeader({ name: 'X-Session-Id', required: false, description: 'UUID giỏ khách (khi chưa đăng nhập)' })
@UseGuards(OptionalJwtGuard)
@Controller('cart')
export class CartController {
    constructor(private readonly cartService: CartService) { }

    @Get()
    @ApiOperation({ summary: 'Xem giỏ hàng (user: Bearer token; khách: header X-Session-Id)' })
    getCart(@CartOwner() owner: CartOwnerInfo) {
        return this.cartService.getCart(owner);
    }

    @Post('items')
    @ApiOperation({ summary: 'Thêm variant vào giỏ (cộng dồn, kiểm tra tồn kho)' })
    addItem(@CartOwner() owner: CartOwnerInfo, @Body() dto: AddCartItemDto) {
        return this.cartService.addItem(owner, dto.variant_id, dto.quantity);
    }

    @Patch('items/:variantId')
    @ApiOperation({ summary: 'Đổi số lượng của một dòng trong giỏ (ghi đè)' })
    updateItem(@CartOwner() owner: CartOwnerInfo, @Param('variantId') variantId: string, @Body() dto: UpdateCartItemDto) {
        return this.cartService.updateItem(owner, variantId, dto.quantity);
    }

    @Delete('items/:variantId')
    @ApiOperation({ summary: 'Xóa một dòng khỏi giỏ' })
    removeItem(@CartOwner() owner: CartOwnerInfo, @Param('variantId') variantId: string) {
        return this.cartService.removeItem(owner, variantId);
    }

    @Delete()
    @ApiOperation({ summary: 'Xóa toàn bộ giỏ' })
    clear(@CartOwner() owner: CartOwnerInfo) {
        return this.cartService.clear(owner);
    }

    @Post('merge')
    @HttpCode(200)
    @ApiOperation({ summary: 'Gộp giỏ khách (session_id) vào giỏ user sau khi đăng nhập (cần Bearer token)' })
    merge(@CartOwner() owner: CartOwnerInfo, @Body() dto: MergeCartDto) {
        return this.cartService.merge(owner, dto.session_id);
    }
}