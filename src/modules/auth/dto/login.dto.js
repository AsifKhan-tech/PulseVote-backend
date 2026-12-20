import Joi from "joi";
import BaseDto from "../../../common/DTO/base.dto.js";

class LoginDto extends BaseDto {
  static schema = Joi.object({
    email: Joi.string()
      .trim()
      .min(2)
      .max(254)
      .email({ tlds: { allow: false } })
      .required()
      .messages({ "any.required": "Email is required" }),
    password: Joi.string()
      .min(8)
      .max(64)
      .required()
      .messages({ "any.required": "Password is required" }),
  });
}

export default LoginDto;
