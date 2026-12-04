import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    Injectable,
    Logger,
    NotFoundException,
    UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { JwtPayload } from '../auth/jwt-payload.interface';
import { AppGateway } from '../gateway/app.gateway';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { CreateReviewDto } from './dto/create-review.dto';
import { QueryReviewsDto } from './dto/query-reviews.dto';
import { Review, ReviewDocument } from './schemas/review.schema';

@Injectable()
export class ReviewsService {
    private readonly logger = new Logger(ReviewsService.name);

    constructor(
        @InjectModel(Review.name) private readonly reviewModel: Model<ReviewDocument>,
        @InjectModel(Product.name) private readonly productModel: Model<ProductDocument>,
        @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
        private readonly gateway: AppGateway,
    ) { }

    // GET /products/:productId/reviews: công khai, mới nhất trước
    async findByProduct(productId: string, q: QueryReviewsDto) {
        const pid = await this.assertProduct(productId);
        const page = q.page ?? 1;
        const limit = q.limit ?? 10;
        const filter = { product_id: pid };

        const [rows, total] = await Promise.all([
            this.reviewModel
                .find(filter as any)
                .sort({ created_at: -1, _id: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .select('guest_name comment rating created_at')
                .lean(),
            this.reviewModel.countDocuments(filter as any),
        ]);

        return { items: rows, total, page, limit, totalPages: Math.ceil(total / limit) };
    }

    // POST /products/:productId/reviews: khách chỉ bình luận; user đăng nhập bình luận và/hoặc chấm sao
    async create(productId: string, user: JwtPayload | undefined, dto: CreateReviewDto) {
        const pid = await this.assertProduct(productId);

        let userId: Types.ObjectId | null = null;
        let displayName: string;

        if (user) {
            if (user.role !== 'CUSTOMER') throw new ForbiddenException('Tài khoản admin không thể đánh giá');
            if (dto.comment === undefined && dto.rating === undefined) {
                throw new BadRequestException('Cần nhập bình luận hoặc số sao');
            }
            const u = await this.userModel
                .findById(user.sub)
                .select('full_name is_banned')
                .lean();
            if (!u || u.is_banned) throw new ForbiddenException('Tài khoản không thể đánh giá');
            userId = new Types.ObjectId(user.sub);
            displayName = u.full_name;
        } else {
            if (dto.rating !== undefined) throw new UnauthorizedException('Cần đăng nhập để chấm sao');
            if (!dto.guest_name) throw new BadRequestException('Vui lòng nhập tên của bạn');
            if (dto.comment === undefined) throw new BadRequestException('Vui lòng nhập nội dung bình luận');
            displayName = dto.guest_name;
        }

        let review: ReviewDocument;
        try {
            review = await this.reviewModel.create({
                product_id: pid,
                user_id: userId,
                guest_name: displayName,
                comment: dto.comment ?? null,
                rating: dto.rating ?? null,
            });
        } catch (err: any) {
            // Unique index một phần: mỗi user chỉ chấm sao 1 lần/sản phẩm
            if (err?.code === 11000) throw new ConflictException('Bạn đã chấm sao cho sản phẩm này rồi');
            throw err;
        }

        // Review đã lưu: từ đây lỗi chỉ ghi log, không làm hỏng review
        const view = {
            _id: review._id,
            product_id: review.product_id,
            guest_name: review.guest_name,
            comment: review.comment,
            rating: review.rating,
            created_at: (review as any).created_at,
        };

        // Có chấm sao thì cộng dồn avg_rating/review_count (1 lệnh nguyên tử, không đọc rồi ghi)
        let product_rating: { avg_rating: number; review_count: number } | null = null;
        if (review.rating !== null) {
            try {
                const p: any = await this.productModel
                    .findOneAndUpdate(
                        { _id: pid } as any,
                        [
                            {
                                $set: {
                                    avg_rating: {
                                        $round: [
                                            {
                                                $divide: [
                                                    {
                                                        $add: [
                                                            { $multiply: [{ $ifNull: ['$avg_rating', 0] }, { $ifNull: ['$review_count', 0] }] },
                                                            review.rating,
                                                        ],
                                                    },
                                                    { $add: [{ $ifNull: ['$review_count', 0] }, 1] },
                                                ],
                                            },
                                            2,
                                        ],
                                    },
                                    review_count: { $add: [{ $ifNull: ['$review_count', 0] }, 1] },
                                },
                            },
                        ] as any,
                        { returnDocument: 'after', projection: 'avg_rating review_count' },
                    )
                    .lean();
                if (p) product_rating = { avg_rating: p.avg_rating, review_count: p.review_count };
            } catch (e: any) {
                this.logger.error(`Chưa cập nhật được điểm sao của sản phẩm ${productId}: ${e?.message}`);
            }
        }

        // Realtime (gateway của C): review mới cho mọi người đang xem sản phẩm
        try {
            this.gateway.emitNewReview(productId, {
                _id: view._id,
                guest_name: view.guest_name,
                comment: view.comment,
                rating: view.rating,
                created_at: view.created_at,
            });
            if (product_rating) {
                this.gateway.emitRatingUpdated(productId, product_rating.avg_rating, product_rating.review_count);
            }
        } catch (e: any) {
            this.logger.warn(`Không phát được realtime cho review ${view._id}: ${e?.message}`);
        }

        return { ...view, product_rating };
    }

    // Id sai → 400; sản phẩm không có hoặc đang ẩn → 404
    private async assertProduct(productId: string): Promise<Types.ObjectId> {
        if (!Types.ObjectId.isValid(productId)) throw new BadRequestException('ID sản phẩm không hợp lệ');
        const pid = new Types.ObjectId(productId);
        const exists = await this.productModel.exists({ _id: pid, status: true } as any);
        if (!exists) throw new NotFoundException('Không tìm thấy sản phẩm');
        return pid;
    }
}