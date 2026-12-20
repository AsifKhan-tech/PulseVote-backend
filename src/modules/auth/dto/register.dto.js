import Joi from "joi";
import BaseDto from "../../../common/DTO/base.dto.js";

class RegisterDto extends BaseDto {
  static schema = Joi.object({
    name: Joi.string()
      .trim()
      .min(2)
      .max(50)
      .required()
      .messages({ "any.required": "Name is required" }),
    email: Joi.string()
      .trim()
      .min(6)
      .max(254)
      .email({ tlds: { allow: false } })
      .required()
      .messages({ "any.required": "email is required" }),
    password: Joi.string()
      .min(8)
      .max(64)
      .required()
      .messages({ "any.required": "Password must contain 8 characters" }),
  });
}

export default RegisterDto;
