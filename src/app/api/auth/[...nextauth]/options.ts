import dbConnect from "@/lib/dbConnect";
import { createUsername } from "@/lib/username";
import UserModel from "@/models/User.model";
import { MongoDBAdapter } from "@auth/mongodb-adapter";
import { NextAuthOptions } from "next-auth";
import GoogleProvider from 'next-auth/providers/google'
import clientPromise from "@/lib/mongoDB_Client";
import CredentialsProvider  from "next-auth/providers/credentials";
import bcrypt from 'bcrypt'

export const authOptions : NextAuthOptions = {
    adapter:MongoDBAdapter(clientPromise),
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        }),
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                email: {label:'Email',type: 'text'},
                password: {label: 'Password',type: 'password'},
            },
            async authorize(credentials) {
                if(!credentials?.email || !credentials.password) {
                    throw new Error('Email and Password are required');
                }

                // the real error names the database server, and this text reaches the browser
                await dbConnect().catch(() => {
                    throw new Error('Sign-in is not available right now. Please try again.');
                });

                const user = await UserModel.findOne({email: credentials.email});

                if(!user) {
                    throw new Error('No user found with this email');
                }
                const isValidPassword = user.password && (await bcrypt.compare(credentials.password, user.password));
                if(!isValidPassword) {
                    throw new Error('Invalid Password');
                }
                return {
                    id : user._id.toString(),
                    email: user.email,
                    name: user.name,
                    image: user.image,
                };
            },
        }),
    ],
    
    session: {
        strategy: 'jwt',
    },
    pages: {
        signIn: '/sign-in'
    },
    callbacks: {
        async jwt({token,user}) {
            // user is only set at the moment of signing in
            if(user?.email) {
                await dbConnect();
                token.id = user.id;
                token.name = user.name ?? "";
                token.email = user.email;
                token.picture = user.image ?? undefined;
                const dbUser = await UserModel.findOne({ email: user.email });
                if (dbUser) {
                    if(!dbUser.username) {
                        dbUser.username = await createUsername(dbUser.name);
                        await dbUser.save();
                    }
                    token.username = dbUser.username;
                }
            }
            return token;
        },
        async session({token,session}) {
            if(token) {
                session.user.id = token.id;
                session.user.email = token.email;
                session.user.name = token.name;
                session.user.image = token.picture;
                session.user.username = token.username;
            }
            return session
        }
    },
    secret: process.env.NEXTAUTH_SECRET,
}
