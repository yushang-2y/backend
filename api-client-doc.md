# 后端API接口对接文档（前端使用）

## 📋 目录
- [一、基础说明](#一基础说明)
- [二、认证相关接口](#二认证相关接口)
- [三、用户相关接口](#三用户相关接口)
- [四、管理员相关接口](#四管理员相关接口)
- [五、商品相关接口](#五商品相关接口)
- [六、财务相关接口](#六财务相关接口)
- [七、游戏业务相关接口](#七游戏业务相关接口)
- [八、前端调用示例](#八前端调用示例)

---

## 一、基础说明

### 基础信息
- **API根地址**: `https://scfrvpjsuole.sealoshzh.site/`
- **基础URL**: `/api`
- **完整API地址**: `https://scfrvpjsuole.sealoshzh.site/api`
- **认证方式**: Bearer Token (JWT)
- **请求头格式**: `Authorization: Bearer {token}`
- **响应格式**: JSON

**接口示例**:
- 登录接口: `POST https://scfrvpjsuole.sealoshzh.site/api/auth/login`
- 获取用户信息: `GET https://scfrvpjsuole.sealoshzh.site/api/user/info`
- 获取商品列表: `GET https://scfrvpjsuole.sealoshzh.site/api/products`

### 统一响应格式

**成功响应**:
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {}
}
```

**失败响应**:
```json
{
  "code": 400,
  "success": false,
  "message": "错误信息",
  "data": {}
}
```

### 错误码说明
- `200`: 成功
- `400`: 请求参数错误
- `401`: 未授权/Token过期
- `403`: 权限不足
- `404`: 资源不存在
- `500`: 服务器错误

---

## 二、认证相关接口

### 2.1 用户登录

**接口**: `POST /api/auth/login`  
**权限**: 公开  
**请求头**: `Content-Type: application/json`

**请求参数**:
```json
{
  "username": "admin1",
  "password": "12345"
}
```

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "登录成功",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "692ef83815bcc2bce2b213de",
      "username": "admin1",
      "role": "admin",
      "starCoins": 0
    }
  }
}
```

**失败响应** (`code: 401`):
```json
{
  "code": 401,
  "success": false,
  "message": "用户名或密码错误",
  "data": {}
}
```

**失败响应** (`code: 400`):
```json
{
  "code": 400,
  "success": false,
  "message": "用户名和密码不能为空",
  "data": {}
}
```

---

### 2.2 用户注册

**接口**: `POST /api/auth/register`  
**权限**: 公开  
**请求头**: `Content-Type: application/json`

**请求参数**:
```json
{
  "username": "testuser",
  "phone": "13800138000",
  "password": "123456",
  "role": "customer"
}
```

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "注册成功",
  "data": {
    "id": "692ef83815bcc2bce2b213de",
    "username": "testuser"
  }
}
```

**失败响应** (`code: 400` - 用户名或手机号已存在):
```json
{
  "code": 400,
  "success": false,
  "message": "用户名或手机号已存在",
  "data": {}
}
```

**失败响应** (`code: 400` - 密码长度不足):
```json
{
  "code": 400,
  "success": false,
  "message": "密码长度至少6位",
  "data": {}
}
```

---

## 三、用户相关接口

> ⚠️ **所有接口都需要在请求头中携带**: `Authorization: Bearer {token}`

### 3.1 获取用户信息

**接口**: `GET /api/user/info`  
**权限**: 需要登录

**请求头**:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "id": "692ef83815bcc2bce2b213de",
    "username": "admin1",
    "phone": "13800000001",
    "role": "admin",
    "avatar": "",
    "starCoins": 0,
    "realNameAuth": {
      "status": "none",
      "realName": "",
      "idCard": ""
    }
  }
}
```

**失败响应** (`code: 401`):
```json
{
  "code": 401,
  "success": false,
  "message": "未授权，请先登录",
  "data": {}
}
```

---

### 3.2 更新用户信息

**接口**: `PUT /api/user/info`  
**权限**: 需要登录

**请求参数** (可选字段):
```json
{
  "avatar": "http://example.com/avatar.jpg",
  "phone": "13800138000"
}
```

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "id": "692ef83815bcc2bce2b213de",
    "username": "admin1",
    "phone": "13800138000",
    "avatar": "http://example.com/avatar.jpg",
    ...
  }
}
```

**失败响应** (`code: 400` - 手机号已被使用):
```json
{
  "code": 400,
  "success": false,
  "message": "手机号已被使用",
  "data": {}
}
```

---

### 3.3 提交实名认证

**接口**: `POST /api/user/real-name-auth`  
**权限**: 需要登录（非客户角色）

**请求参数**:
```json
{
  "realName": "张三",
  "idCard": "110101199001011234",
  "idCardFront": "/uploads/idcard-front-123.jpg",
  "idCardBack": "/uploads/idcard-back-123.jpg"
}
```

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "提交成功，等待审核",
  "data": {
    "status": "pending",
    "realName": "张三",
    "idCard": "110101199001011234",
    "idCardFront": "/uploads/idcard-front-123.jpg",
    "idCardBack": "/uploads/idcard-back-123.jpg"
  }
}
```

**失败响应** (`code: 403` - 客户角色不能提交):
```json
{
  "code": 403,
  "success": false,
  "message": "客户角色不能提交实名认证",
  "data": {}
}
```

---

### 3.4 查询实名认证状态

**接口**: `GET /api/user/real-name-auth/status`  
**权限**: 需要登录

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "status": "pending",
    "realName": "张三",
    "idCard": "110101199001011234",
    "idCardFront": "/uploads/idcard-front-123.jpg",
    "idCardBack": "/uploads/idcard-back-123.jpg",
    "rejectReason": ""
  }
}
```

**状态说明**:
- `none`: 未提交
- `pending`: 审核中
- `approved`: 已通过
- `rejected`: 已拒绝

---

### 3.5 上传身份证照片

**接口**: `POST /api/user/upload-id-card`  
**权限**: 需要登录  
**Content-Type**: `multipart/form-data`

**请求参数**:
- `file`: 图片文件（jpeg, jpg, png, gif）
- `type`: `front` | `back` (正面/背面)

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "上传成功",
  "data": {
    "url": "/uploads/file-1234567890.jpg"
  }
}
```

**失败响应** (`code: 400`):
```json
{
  "code": 400,
  "success": false,
  "message": "请上传图片文件",
  "data": {}
}
```

---

## 四、管理员相关接口

> ⚠️ **所有接口都需要管理员权限**

### 4.1 修改密码（管理员）

**接口**: `POST /api/admin/update-password`  
**权限**: admin | sub_admin | manager

**请求参数**:
```json
{
  "oldPassword": "12345",
  "newPassword": "newpass123"
}
```

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "密码修改成功",
  "data": {}
}
```

**失败响应** (`code: 400` - 旧密码错误):
```json
{
  "code": 400,
  "success": false,
  "message": "旧密码错误",
  "data": {}
}
```

---

### 4.2 注册接单员

**接口**: `POST /api/admin/register-order-taker`  
**权限**: admin | sub_admin

**请求参数**:
```json
{
  "username": "ordertaker1",
  "phone": "13900139000",
  "password": "123456"
}
```

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "注册成功",
  "data": {
    "id": "692ef83815bcc2bce2b213de",
    "username": "ordertaker1",
    "number": 1
  }
}
```

**失败响应** (`code: 400`):
```json
{
  "code": 400,
  "success": false,
  "message": "用户名或手机号已存在",
  "data": {}
}
```

---

### 4.3 删除接单员

**接口**: `DELETE /api/admin/order-taker/:userId`  
**权限**: admin | sub_admin

**路径参数**: `userId` - 用户ID

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "删除成功",
  "data": {}
}
```

**失败响应** (`code: 404`):
```json
{
  "code": 404,
  "success": false,
  "message": "接单员不存在",
  "data": {}
}
```

---

### 4.4 获取接单员列表

**接口**: `GET /api/admin/order-takers`  
**权限**: admin | sub_admin

**查询参数**:
- `page`: 页码（可选，默认1）
- `pageSize`: 每页数量（可选，默认10）
- `keyword`: 搜索关键字（可选，搜索用户名）

**请求示例**: `GET /api/admin/order-takers?page=1&pageSize=10&keyword=test`

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "list": [
      {
        "id": "692ef83815bcc2bce2b213de",
        "username": "ordertaker1",
        "phone": "13900139000",
        "number": 1,
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "total": 1
  }
}
```

---

### 4.5 注册二级管理员

**接口**: `POST /api/admin/register-sub-admin`  
**权限**: admin（仅一级管理员）

**请求参数**:
```json
{
  "username": "subadmin1",
  "phone": "13700137000",
  "password": "123456"
}
```

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "注册成功",
  "data": {
    "id": "692ef83815bcc2bce2b213de",
    "username": "subadmin1",
    "role": "sub_admin"
  }
}
```

**失败响应** (`code: 403`):
```json
{
  "code": 403,
  "success": false,
  "message": "权限不足",
  "data": {}
}
```

---

### 4.6 删除二级管理员

**接口**: `DELETE /api/admin/sub-admin/:userId`  
**权限**: admin（仅一级管理员）

**路径参数**: `userId` - 用户ID

---

### 4.7 获取二级管理员列表

**接口**: `GET /api/admin/sub-admins`  
**权限**: admin（仅一级管理员）

**查询参数**: `page?`, `pageSize?`, `keyword?`

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "list": [
      {
        "id": "692ef83815bcc2bce2b213de",
        "username": "subadmin1",
        "phone": "13700137000",
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "total": 1
  }
}
```

---

## 五、商品相关接口

### 5.1 获取商品列表

**接口**: `GET /api/products`  
**权限**: 公开（部分信息）或需要登录（完整信息）

**查询参数**:
- `status`: `active` | `inactive` | `all` (可选，默认active)
- `page`: 页码（可选）
- `pageSize`: 每页数量（可选）

**请求示例**: `GET /api/products?status=active&page=1&pageSize=10`

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "list": [
      {
        "id": "692ef83815bcc2bce2b213de",
        "name": "商品名称",
        "price": 100,
        "description": "商品描述",
        "image": "/uploads/product-123.jpg",
        "status": "active"
      }
    ],
    "total": 1
  }
}
```

---

### 5.2 获取商品详情

**接口**: `GET /api/products/:productId`  
**权限**: 公开

**路径参数**: `productId` - 商品ID

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "id": "692ef83815bcc2bce2b213de",
    "name": "商品名称",
    "price": 100,
    "description": "商品描述",
    "image": "/uploads/product-123.jpg",
    "status": "active",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**失败响应** (`code: 404`):
```json
{
  "code": 404,
  "success": false,
  "message": "商品不存在",
  "data": {}
}
```

---

### 5.3 创建商品

**接口**: `POST /api/products`  
**权限**: admin | sub_admin | manager

**请求参数**:
```json
{
  "name": "商品名称",
  "price": 100,
  "description": "商品描述",
  "image": "/uploads/product-123.jpg"
}
```

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "创建成功",
  "data": {
    "id": "692ef83815bcc2bce2b213de",
    "name": "商品名称",
    "price": 100,
    "description": "商品描述",
    "image": "/uploads/product-123.jpg",
    "status": "active"
  }
}
```

---

### 5.4 更新商品

**接口**: `PUT /api/products/:productId`  
**权限**: admin | sub_admin | manager

**路径参数**: `productId` - 商品ID

**请求参数**:
```json
{
  "name": "更新后的商品名称",
  "price": 150,
  "description": "更新后的描述",
  "image": "/uploads/product-456.jpg",
  "status": "active"
}
```

---

### 5.5 删除商品

**接口**: `DELETE /api/products/:productId`  
**权限**: admin | sub_admin | manager

**路径参数**: `productId` - 商品ID

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "删除成功",
  "data": {}
}
```

---

### 5.6 购买商品

**接口**: `POST /api/products/:productId/purchase`  
**权限**: 需要登录（客户）

**路径参数**: `productId` - 商品ID

**请求参数**:
```json
{
  "quantity": 1
}
```

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "购买成功",
  "data": {
    "orderId": "692ef83815bcc2bce2b213de",
    "productId": "692ef83815bcc2bce2b213df",
    "quantity": 1,
    "totalPrice": 100,
    "remainingCoins": 900
  }
}
```

**失败响应** (`code: 400` - 余额不足):
```json
{
  "code": 400,
  "success": false,
  "message": "洲币余额不足",
  "data": {}
}
```

**失败响应** (`code: 403` - 非客户角色):
```json
{
  "code": 403,
  "success": false,
  "message": "只有客户可以购买商品",
  "data": {}
}
```

---

### 5.7 上传商品图片

**接口**: `POST /api/products/upload-image`  
**权限**: admin | sub_admin | manager  
**Content-Type**: `multipart/form-data`

**请求参数**:
- `image`: 图片文件

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "上传成功",
  "data": {
    "url": "/uploads/image-1234567890.jpg"
  }
}
```

---

### 5.8 生成商品二维码

**接口**: `POST /api/products/:productId/qrcode`  
**权限**: admin（仅一级管理员）

**路径参数**: `productId` - 商品ID

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "生成成功",
  "data": {
    "qrcodeUrl": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA..."
  }
}
```

**失败响应** (`code: 403`):
```json
{
  "code": 403,
  "success": false,
  "message": "权限不足",
  "data": {}
}
```

---

## 六、财务相关接口

### 6.1 创建充值订单

**接口**: `POST /api/finance/recharge`  
**权限**: 需要登录

**请求参数**:
```json
{
  "amount": 100,
  "paymentMethod": "wechat"
}
```

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "充值成功",
  "data": {
    "orderId": "692ef83815bcc2bce2b213de",
    "amount": 100,
    "starCoins": 100,
    "paymentInfo": {}
  }
}
```

**失败响应** (`code: 400`):
```json
{
  "code": 400,
  "success": false,
  "message": "充值金额必须大于0",
  "data": {}
}
```

---

### 6.2 查询充值记录

**接口**: `GET /api/finance/recharge/records`  
**权限**: 需要登录

**查询参数**:
- `page`: 页码（可选）
- `pageSize`: 每页数量（可选）
- `startDate`: 开始日期（可选，格式：YYYY-MM-DD）
- `endDate`: 结束日期（可选，格式：YYYY-MM-DD）

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "list": [
      {
        "id": "692ef83815bcc2bce2b213de",
        "amount": 100,
        "starCoins": 100,
        "status": "completed",
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "total": 1
  }
}
```

---

### 6.3 创建购买订单

**接口**: `POST /api/finance/purchase`  
**权限**: 需要登录（客户）

**请求参数**:
```json
{
  "productId": "692ef83815bcc2bce2b213de",
  "quantity": 1
}
```

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "订单创建成功",
  "data": {}
}
```

---

### 6.4 查询购买记录

**接口**: `GET /api/finance/purchase/records`  
**权限**: 需要登录

**查询参数**:
- `page`: 页码（可选）
- `pageSize`: 每页数量（可选）
- `type`: `all` | `recharge` | `purchase` (可选)

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "list": [
      {
        "id": "692ef83815bcc2bce2b213de",
        "type": "purchase",
        "amount": 100,
        "description": "购买商品: 商品名称",
        "createdAt": "2024-01-01T00:00:00.000Z"
      },
      {
        "id": "692ef83815bcc2bce2b213df",
        "type": "recharge",
        "amount": 200,
        "description": "充值",
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "total": 2
  }
}
```

---

### 6.5 提交报账申请

**接口**: `POST /api/finance/reimbursement`  
**权限**: 需要登录（接单员）

**请求参数**:
```json
{
  "amount": 100,
  "description": "交通费用",
  "attachments": ["/uploads/receipt-123.jpg"]
}
```

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "提交成功",
  "data": {
    "id": "692ef83815bcc2bce2b213de",
    "amount": 100,
    "description": "交通费用",
    "status": "pending"
  }
}
```

**失败响应** (`code: 403`):
```json
{
  "code": 403,
  "success": false,
  "message": "只有接单员可以提交报账",
  "data": {}
}
```

---

### 6.6 查询报账记录

**接口**: `GET /api/finance/reimbursement/records`  
**权限**: 需要登录

**查询参数**:
- `page`: 页码（可选）
- `pageSize`: 每页数量（可选）
- `status`: `pending` | `approved` | `rejected` (可选)

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "list": [
      {
        "id": "692ef83815bcc2bce2b213de",
        "amount": 100,
        "description": "交通费用",
        "status": "pending",
        "createdAt": "2024-01-01T00:00:00.000Z",
        "reviewedAt": null
      }
    ],
    "total": 1
  }
}
```

---

### 6.7 审核报账

**接口**: `POST /api/finance/reimbursement/:id/approve`  
**权限**: admin | sub_admin | manager

**路径参数**: `id` - 报账ID

**请求参数**:
```json
{
  "action": "approve",
  "comment": "审核通过"
}
```

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "审核通过",
  "data": {}
}
```

**失败响应** (`code: 400`):
```json
{
  "code": 400,
  "success": false,
  "message": "操作类型错误",
  "data": {}
}
```

---

### 6.8 获取财务统计数据

**接口**: `GET /api/finance/statistics`  
**权限**: admin | sub_admin | manager

**查询参数**:
- `startDate`: 开始日期（可选）
- `endDate`: 结束日期（可选）

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "totalRevenue": 10000,
    "totalRecharge": 5000,
    "totalPurchase": 3000,
    "totalReimbursement": 2000,
    "period": "全部"
  }
}
```

---

### 6.9 获取抽成配置

**接口**: `GET /api/finance/commission/config`  
**权限**: admin | sub_admin | manager

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "orderTakerRate": 0.3,
    "platformRate": 0.7
  }
}
```

---

### 6.10 更新抽成配置

**接口**: `POST /api/finance/commission/config`  
**权限**: admin | sub_admin | manager

**请求参数**:
```json
{
  "orderTakerRate": 0.3,
  "platformRate": 0.7
}
```

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "更新成功",
  "data": {
    "orderTakerRate": 0.3,
    "platformRate": 0.7
  }
}
```

---

### 6.11 获取客户本月消费排名

**接口**: `GET /api/finance/ranking/customer-consumption`  
**权限**: 公开或需要登录

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "list": [
      {
        "userId": "692ef83815bcc2bce2b213de",
        "username": "customer1",
        "totalConsumption": 1000,
        "rank": 1
      }
    ],
    "period": "2024-01"
  }
}
```

---

### 6.12 获取接单员本月收入排名

**接口**: `GET /api/finance/ranking/order-taker-income`  
**权限**: 公开或需要登录

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "list": [
      {
        "userId": "692ef83815bcc2bce2b213de",
        "username": "ordertaker1",
        "number": 1,
        "totalIncome": 5000,
        "rank": 1
      }
    ],
    "period": "2024-01"
  }
}
```

---

## 七、游戏业务相关接口

### 7.1 获取热门游戏列表

**接口**: `GET /api/game/hot-games`  
**权限**: 公开

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "list": [
      {
        "id": "692ef83815bcc2bce2b213de",
        "name": "王者荣耀",
        "icon": "/uploads/game-icon-123.jpg",
        "description": "游戏描述"
      }
    ]
  }
}
```

---

### 7.2 获取游戏详情

**接口**: `GET /api/game/:gameId`  
**权限**: 公开

**路径参数**: `gameId` - 游戏ID

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "id": "692ef83815bcc2bce2b213de",
    "name": "王者荣耀",
    "icon": "/uploads/game-icon-123.jpg",
    "description": "游戏描述",
    "isHot": true
  }
}
```

---

### 7.3 获取电竞教练/服务列表

**接口**: `GET /api/game/coaches`  
**权限**: 公开或需要登录

**查询参数**:
- `gameId`: 游戏ID（可选）
- `page`: 页码（可选）
- `pageSize`: 每页数量（可选）

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "list": [
      {
        "id": "692ef83815bcc2bce2b213de",
        "name": "教练名称",
        "gameId": "692ef83815bcc2bce2b213df",
        "price": 100,
        "rating": 4.5,
        "avatar": "/uploads/coach-avatar-123.jpg"
      }
    ],
    "total": 1
  }
}
```

---

### 7.4 获取教练详情

**接口**: `GET /api/game/coaches/:coachId`  
**权限**: 公开或需要登录

**路径参数**: `coachId` - 教练ID

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "id": "692ef83815bcc2bce2b213de",
    "name": "教练名称",
    "gameId": "692ef83815bcc2bce2b213df",
    "gameName": "王者荣耀",
    "price": 100,
    "rating": 4.5,
    "avatar": "/uploads/coach-avatar-123.jpg",
    "description": "教练描述"
  }
}
```

---

### 7.5 创建订单

**接口**: `POST /api/game/orders`  
**权限**: 需要登录（客户）

**请求参数**:
```json
{
  "gameId": "692ef83815bcc2bce2b213de",
  "coachId": "692ef83815bcc2bce2b213df",
  "serviceType": "陪练",
  "duration": 2,
  "requirements": "需要高端局陪练"
}
```

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "订单创建成功",
  "data": {
    "id": "692ef83815bcc2bce2b213de",
    "gameId": "692ef83815bcc2bce2b213df",
    "coachId": "692ef83815bcc2bce2b213dg",
    "amount": 200,
    "status": "pending"
  }
}
```

**失败响应** (`code: 400` - 余额不足):
```json
{
  "code": 400,
  "success": false,
  "message": "洲币余额不足",
  "data": {}
}
```

---

### 7.6 获取订单列表

**接口**: `GET /api/game/orders`  
**权限**: 需要登录

**查询参数**:
- `page`: 页码（可选）
- `pageSize`: 每页数量（可选）
- `status`: 订单状态（可选）
- `role`: `customer` | `order_taker` (可选，根据角色过滤)

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "list": [
      {
        "id": "692ef83815bcc2bce2b213de",
        "gameId": "692ef83815bcc2bce2b213df",
        "coachId": "692ef83815bcc2bce2b213dg",
        "customerId": "692ef83815bcc2bce2b213dh",
        "orderTakerId": "692ef83815bcc2bce2b213di",
        "status": "pending",
        "amount": 200,
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "total": 1
  }
}
```

---

### 7.7 获取订单详情

**接口**: `GET /api/game/orders/:orderId`  
**权限**: 需要登录

**路径参数**: `orderId` - 订单ID

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "id": "692ef83815bcc2bce2b213de",
    "type": "game",
    "gameId": "692ef83815bcc2bce2b213df",
    "gameName": "王者荣耀",
    "coachId": "692ef83815bcc2bce2b213dg",
    "coachName": "教练名称",
    "customerId": "692ef83815bcc2bce2b213dh",
    "customerName": "customer1",
    "orderTakerId": "692ef83815bcc2bce2b213di",
    "orderTakerName": "ordertaker1",
    "status": "pending",
    "amount": 200,
    "totalPrice": 200,
    "serviceType": "陪练",
    "duration": 2,
    "requirements": "需要高端局陪练",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

---

### 7.8 接单员接单

**接口**: `POST /api/game/orders/:orderId/accept`  
**权限**: 需要登录（接单员）

**路径参数**: `orderId` - 订单ID

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "接单成功",
  "data": {
    "id": "692ef83815bcc2bce2b213de",
    "status": "accepted",
    "orderTakerId": "692ef83815bcc2bce2b213di"
  }
}
```

**失败响应** (`code: 400` - 订单已被接取):
```json
{
  "code": 400,
  "success": false,
  "message": "订单已被接取",
  "data": {}
}
```

---

### 7.9 更新订单状态

**接口**: `PUT /api/game/orders/:orderId/status`  
**权限**: 需要登录（接单员/客户）

**路径参数**: `orderId` - 订单ID

**请求参数**:
```json
{
  "status": "completed"
}
```

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "更新成功",
  "data": {
    "id": "692ef83815bcc2bce2b213de",
    "status": "completed"
  }
}
```

---

### 7.10 获取推荐官信息

**接口**: `GET /api/game/referrers`  
**权限**: 公开或需要登录

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "list": [
      {
        "id": "692ef83815bcc2bce2b213de",
        "name": "推荐官名称",
        "avatar": "/uploads/referrer-avatar-123.jpg",
        "description": "推荐官描述"
      }
    ]
  }
}
```

---

### 7.11 创建推荐关系

**接口**: `POST /api/game/referral`  
**权限**: 需要登录

**请求参数**:
```json
{
  "referrerId": "692ef83815bcc2bce2b213de",
  "customerId": "692ef83815bcc2bce2b213df"
}
```

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "创建成功",
  "data": {
    "id": "692ef83815bcc2bce2b213de",
    "referrerId": "692ef83815bcc2bce2b213df",
    "customerId": "692ef83815bcc2bce2b213dg"
  }
}
```

**失败响应** (`code: 400`):
```json
{
  "code": 400,
  "success": false,
  "message": "推荐关系已存在",
  "data": {}
}
```

---

### 7.12 获取推荐奖励记录

**接口**: `GET /api/game/referral/rewards`  
**权限**: 需要登录

**查询参数**:
- `page`: 页码（可选）
- `pageSize`: 每页数量（可选）

**成功响应** (`code: 200`):
```json
{
  "code": 200,
  "success": true,
  "message": "操作成功",
  "data": {
    "list": [
      {
        "id": "692ef83815bcc2bce2b213de",
        "referrerId": "692ef83815bcc2bce2b213df",
        "orderId": "692ef83815bcc2bce2b213dg",
        "reward": 50,
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "total": 1
  }
}
```

---

## 八、前端调用示例

### 8.1 Axios 配置示例

```javascript
import axios from 'axios';

// 创建axios实例
const api = axios.create({
  baseURL: 'https://scfrvpjsuole.sealoshzh.site/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// 请求拦截器 - 添加token
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  error => {
    return Promise.reject(error);
  }
);

// 响应拦截器 - 统一处理错误
api.interceptors.response.use(
  response => {
    return response.data;
  },
  error => {
    if (error.response) {
      const { code, message } = error.response.data;
      if (code === 401) {
        // Token过期，跳转登录
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
      return Promise.reject(error.response.data);
    }
    return Promise.reject(error);
  }
);

export default api;
```

### 8.2 接口调用示例

```javascript
// 登录
export const login = (username, password) => {
  return api.post('/auth/login', { username, password });
};

// 获取用户信息
export const getUserInfo = () => {
  return api.get('/user/info');
};

// 获取商品列表
export const getProducts = (params) => {
  return api.get('/products', { params });
};

// 购买商品
export const purchaseProduct = (productId, quantity) => {
  return api.post(`/products/${productId}/purchase`, { quantity });
};

// 文件上传
export const uploadFile = (file, type) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('type', type);
  return api.post('/user/upload-id-card', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
};
```

### 8.3 TypeScript 类型定义示例

```typescript
// 统一响应类型
interface ApiResponse<T = any> {
  code: number;
  success: boolean;
  message: string;
  data: T;
}

// 用户信息类型
interface UserInfo {
  id: string;
  username: string;
  phone: string;
  role: 'admin' | 'sub_admin' | 'manager' | 'order_taker' | 'customer';
  avatar: string;
  starCoins: number;
  realNameAuth: {
    status: 'pending' | 'approved' | 'rejected' | 'none';
    realName: string;
    idCard: string;
  };
}

// 登录响应类型
interface LoginResponse {
  token: string;
  user: {
    id: string;
    username: string;
    role: string;
    starCoins: number;
  };
}

// 分页响应类型
interface PaginatedResponse<T> {
  list: T[];
  total: number;
}
```

---

## 九、注意事项

1. **Token管理**: 
   - 登录成功后保存token到localStorage
   - 每次请求自动携带token
   - Token过期（401）时清除token并跳转登录

2. **文件上传**:
   - 使用`multipart/form-data`格式
   - 图片文件限制：jpeg, jpg, png, gif
   - 文件大小限制：5MB

3. **分页参数**:
   - `page`: 从1开始
   - `pageSize`: 默认10

4. **日期格式**:
   - 请求参数：`YYYY-MM-DD`
   - 响应格式：ISO 8601 (`2024-01-01T00:00:00.000Z`)

5. **错误处理**:
   - 统一检查`code`和`success`字段
   - 显示`message`字段的错误信息
   - 401错误需要重新登录
   - 403错误提示权限不足

6. **角色权限**:
   - `admin`: 一级管理员（所有权限）
   - `sub_admin`: 二级管理员（不能管理一级管理员）
   - `manager`: 管理层（查看、审核权限）
   - `order_taker`: 接单员（接单、报账）
   - `customer`: 客户（购买、充值）

---

**文档版本**: v1.0  
**最后更新**: 2024年  
**服务器地址**: `https://scfrvpjsuole.sealoshzh.site/api`

