<?php
namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function register(Request $request) {
        // Registration disabled - return Forbidden. To re-enable, restore the original
        // validation and user creation logic below.
        return response()->json(['message' => 'Registration is disabled'], 403);

        /*
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'email' => 'required|email|unique:users',
            'password' => 'required|min:6',
        ]);

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
        ]);

        return response()->json(['message' => 'User registered successfully']);
        */
    }

    public function login(Request $request) {
        $data = $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        $user = User::where('email', $data['email'])->first();

        if (!$user || !Hash::check($data['password'], $user->password)) {
            return response()->json(['error' => 'Invalid credentials'], 401);
        }

        // create a personal access token so SPA can use bearer auth
        $token = $user->createToken('api-token')->plainTextToken;

        // also store session for compatibility
        session(['user_id' => $user->id]);

        return response()->json(['message' => 'Login successful', 'user' => $user, 'token' => $token]);
    }

    public function logout() {
        // Attempt to revoke a token if provided either via Authorization header or request body
        $tokenString = request()->bearerToken() ?? request()->input('token');
        if ($tokenString) {
            // Find the personal access token and delete it
            try {
                $tokenModel = PersonalAccessToken::findToken($tokenString);
                if ($tokenModel) {
                    $tokenModel->delete();
                }
            } catch (\Exception $e) {
                // ignore token deletion errors
            }
        }

        session()->forget('user_id');
        return response()->json(['message' => 'Logged out']);
    }
}
