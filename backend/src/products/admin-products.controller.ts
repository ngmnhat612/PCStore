import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    Query,
    UploadedFiles,
    UseGuards,
    UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import {
    AdminProductsService,
    MAX_UPLOAD_IMAGES,
    MAX_UPLOAD_IMAGE_BYTES,
    UploadedImageFile,
} from './admin-products.service';
import { UpdateStockDto } from './dto/update-stock.dto';
import { UploadImagesDto } from './dto/upload-images.dto';

@ApiTags('admin-products')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/products')
export class AdminProductsController {
    constructor(private readonly adminProductsService: AdminProductsService) { }

    @Get()
    @ApiOperation({ summary: '[ADMIN] Danh sách sản phẩm, bao gồm cả sản phẩm đã ẩn' })
    @ApiQuery({ name: 'search', required: false, description: 'Tìm theo tên, thương hiệu hoặc danh mục' })
    @ApiQuery({ name: 'page', required: false, example: 1 })
    @ApiQuery({ name: 'limit', required: false, example: 20 })
    findAll(
        @Query('search') search?: string,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
    ) {
        return this.adminProductsService.findAll({ search, page, limit });
    }

    @Get(':id')
    @ApiOperation({ summary: '[ADMIN] Chi tiết sản phẩm, gồm brand, category, variants và images' })
    findOne(@Param('id') id: string) {
        return this.adminProductsService.findOne(id);
    }

    @Post('upload-images')
    @ApiOperation({ summary: '[ADMIN] Upload tối đa 10 ảnh (<=5MB/ảnh), trả về image_path để gửi khi tạo/sửa sản phẩm' })
    @ApiConsumes('multipart/form-data')
    @UseInterceptors(
        FilesInterceptor('files', MAX_UPLOAD_IMAGES, {
            // Không khai báo storage/dest => multer dùng memory storage (file nằm trong file.buffer)
            limits: { fileSize: MAX_UPLOAD_IMAGE_BYTES, files: MAX_UPLOAD_IMAGES },
        }),
    )
    uploadImages(@UploadedFiles() files: UploadedImageFile[], @Body() dto: UploadImagesDto) {
        return this.adminProductsService.uploadImages(files, dto);
    }

    @Post()
    @ApiOperation({ summary: '[ADMIN] Tạo sản phẩm (ít nhất 2 variants đang bán, 3 ảnh, mô tả 5 dòng)' })
    create(@Body() dto: CreateProductDto) {
        return this.adminProductsService.create(dto);
    }

    @Patch(':id')
    @ApiOperation({ summary: '[ADMIN] Sửa sản phẩm, merge variant theo _id và thay ảnh khi gửi images' })
    update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
        return this.adminProductsService.update(id, dto);
    }

    @Patch(':id/variants/:variantId/stock')
    @ApiOperation({ summary: '[ADMIN] Cập nhật tồn kho của một variant' })
    updateVariantStock(
        @Param('id') id: string,
        @Param('variantId') variantId: string,
        @Body() dto: UpdateStockDto,
    ) {
        return this.adminProductsService.updateVariantStock(id, variantId, dto);
    }

    @Delete(':id')
    @ApiOperation({ summary: '[ADMIN] Xóa mềm sản phẩm (status=false)' })
    remove(@Param('id') id: string) {
        return this.adminProductsService.remove(id);
    }
}
