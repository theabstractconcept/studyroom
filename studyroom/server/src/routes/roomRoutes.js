const router = require('express').Router();
const c = require('../controllers/roomController');
const { protect, authorize } = require('../middleware/auth');
const { loadRoom, requireRoomHost } = require('../middleware/room');

router.use(protect); // every room route needs a logged-in user

router.post('/', authorize('host'), c.createRoom); // RBAC: host role only
router.post('/join', c.joinRoom);
router.get('/mine', c.myRooms);

router.get('/:code', loadRoom, c.getRoom);
router.get('/:code/leaderboard', loadRoom, c.leaderboard);
router.patch('/:code/studying', loadRoom, c.setStudying);

// Host-only: role check + "is this MY room" check
router.post('/:code/timer/start', authorize('host'), loadRoom, requireRoomHost, c.startTimer);
router.post('/:code/timer/stop', authorize('host'), loadRoom, requireRoomHost, c.stopTimer);
router.delete('/:code/members/:userId', authorize('host'), loadRoom, requireRoomHost, c.removeMember);

module.exports = router;
