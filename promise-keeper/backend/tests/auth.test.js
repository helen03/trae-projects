const request = require('supertest');
const app = require('../src/index');

describe('Auth API', () => {
  describe('POST /api/auth/send-code', () => {
    it('should return error for invalid phone', async () => {
      const res = await request(app)
        .post('/api/auth/send-code')
        .send({ phone: '123' });
      
      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should send code for valid phone', async () => {
      const res = await request(app)
        .post('/api/auth/send-code')
        .send({ phone: '13800138000' });
      
      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('POST /api/auth/login', () => {
    it('should return error for missing fields', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ phone: '13800138000' });
      
      expect(res.statusCode).toBe(400);
    });

    it('should return error for invalid code', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ phone: '13800138000', code: '0000' });
      
      expect(res.statusCode).toBe(400);
    });
  });
});

describe('Goals API', () => {
  let authToken;
  let userId;

  beforeAll(async () => {
    const loginRes = await request(app)
      .post('/api/auth/send-code')
      .send({ phone: '13900139000' });
    
    const codeRes = await request(app)
      .post('/api/auth/login')
      .send({ phone: '13900139000', code: '123456' });
    
    if (codeRes.body.success) {
      authToken = codeRes.body.data.token;
      userId = codeRes.body.data.user.id;
    }
  });

  describe('GET /api/goals', () => {
    it('should return error without auth', async () => {
      const res = await request(app)
        .get('/api/goals');
      
      expect(res.statusCode).toBe(401);
    });

    it('should return goals with auth', async () => {
      const res = await request(app)
        .get('/api/goals')
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('POST /api/goals', () => {
    it('should create a new goal', async () => {
      const res = await request(app)
        .post('/api/goals')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Test Goal',
          description: 'Test Description',
          target_days: 30,
          deposit_amount: 10
        });
      
      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
    });
  });
});

describe('Health Check', () => {
  it('should return OK', async () => {
    const res = await request(app)
      .get('/health');
    
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
