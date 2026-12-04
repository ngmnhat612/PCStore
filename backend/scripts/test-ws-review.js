// Dùng: node scripts/test-ws-review.js <productId>
const { io } = require('socket.io-client');

const productId = process.argv[2];
if (!productId) {
    console.error('Thiếu productId. Dùng: node scripts/test-ws-review.js <productId>');
    process.exit(1);
}

const socket = io('http://localhost:3001');
socket.on('connect', () => {
    console.log('Đã kết nối', socket.id);
    socket.emit('join:product', { productId });
    console.log('Đang nghe sản phẩm', productId, '... (Ctrl+C để thoát)');
});
socket.on('review:new', (d) => console.log('review:new     ', JSON.stringify(d)));
socket.on('rating:updated', (d) => console.log('rating:updated ', JSON.stringify(d)));
socket.on('connect_error', (e) => console.log('Lỗi kết nối:', e.message));