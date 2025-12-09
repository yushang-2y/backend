// 统一响应格式
const sendResponse = (res, code = 200, success = true, message = '操作成功', data = {}) => {
  res.status(code).json({
    code,
    success,
    message,
    data
  });
};

// 成功响应
const sendSuccess = (res, data = {}, message = '操作成功') => {
  sendResponse(res, 200, true, message, data);
};

// 错误响应
const sendError = (res, code = 500, message = '服务器错误', data = {}) => {
  sendResponse(res, code, false, message, data);
};

module.exports = {
  sendResponse,
  sendSuccess,
  sendError
};

