import Joi from "joi";

class BaseDto {
  static schema = Joi.object({});

  static validate(data) {
    // this = DTO class, schema = the Joi object inside the DTO class
    const { error, value } = this.schema.validate(data, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      // const errors = error.details.map((d) => d.message);
      return {
        errors: error.details.map((d) => d.message),
        value: null,
      };
    }

    return { errors: null, value };
  }
}

export default BaseDto;
