import Joi from "joi";

import BaseDto from "../../../common/DTO/base.dto.js";

class ResetPasswordDto extends BaseDto {
  static schema = Joi.object({
    password: Joi.string()
      .min(8)
      .max(64)
      .required()
      .messages({ "any.required": "Password is required" }),
  });
}

export default ResetPasswordDto;
