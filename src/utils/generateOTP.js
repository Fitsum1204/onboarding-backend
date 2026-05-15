const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  const otp = generateOTP();

  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + 5);
  
  await prisma.otp.create({
    data: {
      code: otp,
      userId: user.id,
      expiresAt,
    },
  }); 