import { ZodObject, ZodError } from "zod";
import { RequestHandler } from "express";

export const validate =
  (schemas: {
    body?: ZodObject;
    query?: ZodObject;
    params?: ZodObject;
  }): RequestHandler =>
  async (req, res, next) => {
    try {
      if (schemas.body) {
        // body boleh dioverwrite
        req.body = await schemas.body.parseAsync(req.body);
      }
      if (schemas.query) {
        // query simpan ke res.locals (jangan assign ke req.query)
        const parsedQuery = await schemas.query.parseAsync(req.query);
        res.locals.query = parsedQuery;
      }
      if (schemas.params) {
        // params simpan ke res.locals (jangan assign ke req.params)
        const parsedParams = await schemas.params.parseAsync(req.params);
        res.locals.params = parsedParams;
      }
      return next();
    } catch (err) {
      if (err instanceof ZodError) {
        return next({
          status: 400,
          message: "Validation failed",
          issues: err.issues,
        });
      }
      return next(err);
    }
  };
