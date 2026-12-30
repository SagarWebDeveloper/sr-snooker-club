const serverless = require('serverless-http');
const { app, connectDb } = require('../../server/index');

let handler = null;

exports.handler = async (event, context) => {
  if (!handler) {
    await connectDb();
    handler = serverless(app, { binary: ['image/*'] });
  }
  return handler(event, context);
};
