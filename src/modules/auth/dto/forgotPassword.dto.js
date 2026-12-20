import Joi from "joi";

import BaseDto from "../../../common/DTO/base.dto.js";

class ForgotPasswordDto extends BaseDto {
  static schema = Joi.object({
    email: Joi.string()
      .trim()
      .min(2)
      .max(254)
      .email({ tlds: { allow: false } })
      .required()
      .messages({ "any.required": "Email is required" }),
  });
}

export default ForgotPasswordDto;
