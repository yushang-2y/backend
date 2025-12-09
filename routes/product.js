const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authenticate, isAdmin, isSuperAdmin } = require('../middleware/auth');
const upload = require('../utils/upload');

// 获取商品列表（公开）
router.get('/', productController.getProducts);

// 获取商品详情（公开）
router.get('/:productId', productController.getProduct);

// 创建商品（管理员）
router.post('/', authenticate, isAdmin, productController.createProduct);

// 更新商品（管理员）
router.put('/:productId', authenticate, isAdmin, productController.updateProduct);

// 删除商品（管理员）
router.delete('/:productId', authenticate, isAdmin, productController.deleteProduct);

// 购买商品（客户）
router.post('/:productId/purchase', authenticate, productController.purchaseProduct);

// 上传商品图片（管理员）
router.post('/upload-image', authenticate, isAdmin, upload.single('image'), productController.uploadImage);

// 生成商品二维码（一级管理员）
router.post('/:productId/qrcode', authenticate, isSuperAdmin, productController.generateQRCode);

module.exports = router;

