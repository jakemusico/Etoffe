<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        try {
            $validated = $request->validate([
                'first_name' => 'required|string|max:255',
                'last_name'  => 'required|string|max:255',
                'email'    => 'required|string|email|max:255|unique:users',
                'phone'    => 'required|string|max:20',
                'password' => 'required|string|min:6|confirmed',
            ]);

            // Ensure roles exist
            \App\Models\Role::firstOrCreate(['role_id' => 1], ['role_name' => 'Admin']);
            \App\Models\Role::firstOrCreate(['role_id' => 2], ['role_name' => 'User']);

            $user = User::create([
                'email'    => $validated['email'],
                'password_hash' => Hash::make($validated['password']),
                'role_id'  => 2, // Default to user
            ]);

            $user->profile()->create([
                'first_name' => $validated['first_name'],
                'last_name'  => $validated['last_name'],
                'phone'      => $validated['phone'],
            ]);

            if ($request->address) {
                $user->addresses()->create([
                    'address' => $request->address,
                    'recipient_name' => $validated['first_name'] . ' ' . $validated['last_name'],
                    'recipient_phone' => $validated['phone'],
                    'is_default' => true,
                ]);
            }

            $token = $user->createToken('auth_token')->plainTextToken;

            return response()->json([
                'message' => 'Registration successful',
                'user'    => $user->load(['profile', 'defaultAddress']),
                'token'   => $token,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Registration failed: ' . $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ], 500);
        }
    }

    public function login(Request $request)
    {
        $request->validate([
            'email'    => 'required|string|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password_hash)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        if ($user->status === 'suspended') {
            throw ValidationException::withMessages([
                'email' => ['Your account has been suspended. Please contact support.'],
            ]);
        }


        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Login successful',
            'user'    => $user->load(['profile', 'defaultAddress']),
            'token'   => $token,
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out successfully']);
    }

    public function user(Request $request)
    {
        return response()->json($request->user()->load(['profile', 'defaultAddress']));
    }

    public function updateProfile(Request $request)
    {
        try {
            $validated = $request->validate([
                'first_name'    => 'required|string|max:255',
                'last_name'     => 'required|string|max:255',
                'email'         => 'required|string|email|max:255|unique:users,email,' . $request->user()->user_id . ',user_id',
                'phone'         => 'nullable|string|max:20',
                'address'       => 'nullable|string',
                'profile_image' => 'nullable|image|mimes:jpg,jpeg,png|max:10240',
            ]);

            $user = $request->user();
            
            $profileImagePath = $user->profile?->profile_photo;
            if ($request->hasFile('profile_image')) {
                // Delete old image if exists
                if ($profileImagePath) {
                    \Illuminate\Support\Facades\Storage::disk('public')->delete($profileImagePath);
                }
                $profileImagePath = $request->file('profile_image')->store('profiles', 'public');
            }

            $user->email = $validated['email'];
            $user->save();

            // Sync with profiles table
            $user->profile()->updateOrCreate(
                ['user_id' => $user->user_id],
                [
                    'first_name' => $validated['first_name'],
                    'last_name' => $validated['last_name'],
                    'phone' => $validated['phone'],
                    'profile_photo' => $profileImagePath
                ]
            );

            // Sync with addresses table (only if address is provided)
            if (!empty($validated['address'])) {
                $user->addresses()->updateOrCreate(
                    ['user_id' => $user->user_id, 'is_default' => true],
                    [
                        'address' => $validated['address'],
                        'recipient_name' => $validated['first_name'] . ' ' . $validated['last_name'],
                        'recipient_phone' => $validated['phone']
                    ]
                );
            }

            return response()->json([
                'message' => 'Profile updated successfully',
                'user'    => $user->load('profile'),
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Update failed: ' . $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ], 500);
        }
    }

    public function changePassword(Request $request)
    {
        $validated = $request->validate([
            'current_password' => 'required|string',
            'new_password'     => 'required|string|min:8',
        ]);

        $user = $request->user();

        if (!Hash::check($validated['current_password'], $user->password_hash)) {
            return response()->json([
                'message' => 'Current password is incorrect',
            ], 422);
        }

        $user->update([
            'password_hash' => Hash::make($validated['new_password']),
        ]);

        return response()->json([
            'message' => 'Password changed successfully',
        ]);
    }

    public function deleteAccount(Request $request)
    {
        $user = $request->user();
        $user->currentAccessToken()->delete();
        $user->delete();

        return response()->json([
            'message' => 'Account deleted successfully',
        ]);
    }
}
