import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { OptionalJwtGuard } from '../auth/guards/optional-jwt-auth.guard';
import type { JwtPayload } from '../auth/jwt-payload.interface';
import { CreateReviewDto } from './dto/create-review.dto';
import { QueryReviewsDto } from './dto/query-reviews.dto';
import { ReviewsService } from './reviews.service';

@ApiTags('reviews')
@Controller('products/:productId/reviews')
export class ReviewsController {
    constructor(private readonly reviewsService: ReviewsService) { }

    @Get()
    @ApiOperation({ summary: 'Danh sách bình luận/đánh giá của sản phẩm (công khai), mới nhất trước' })
    findByProduct(@Param('productId') productId: string, @Query() query: QueryReviewsDto) {
        return this.reviewsService.findByProduct(productId, query);
    }

    @Post()
    @UseGuards(OptionalJwtGuard)
    @ApiBearerAuth()
    @ApiOperation({
        summary: 'Gửi bình luận (khách: cần guest_name + comment) hoặc bình luận/chấm sao (user đăng nhập, mỗi sản phẩm chấm 1 lần)',
    })
    create(
        @Param('productId') productId: string,
        @CurrentUser() user: JwtPayload | undefined,
        @Body() dto: CreateReviewDto,
    ) {
        return this.reviewsService.create(productId, user, dto);
    }
}