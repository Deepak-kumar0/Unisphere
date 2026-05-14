import express from "express";

const buildResourceRouter = (controller, middleware = []) => {
  const router = express.Router();

  router
    .route("/")
    .get(...middleware, controller.getAll)
    .post(...middleware, controller.create);

  return router;
};

export default buildResourceRouter;
