'use client';

import {useEffect} from 'react';
import {useRouter} from 'next/navigation';

const EmailVerifyPage = ({params}) => {
    const router = useRouter();
    const {id} = params;
    useEffect(() => {
        const verifyEmail = async () => {
            try {
                const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}api/v1/users/confirmEmail/${id}`, {
                    method: 'GET',
                });
                console.log('Email verification response:', response);
                // if (response.ok) {
                //     router.push('/email-verified-successfully');
                // } else {
                //     router.push('/email-verification-failed');
                // }   
            } catch (error) {
                router.push('/email-verification-failed');
            } finally {
                router.push('/sign-in');
            }
        };
        verifyEmail();
    }, [id, router]);

    return (
        <div className="flex items-center justify-center h-screen">
            <h1 className='m-0'>Verifying your email...</h1>
        </div>
    );
};

export default EmailVerifyPage;